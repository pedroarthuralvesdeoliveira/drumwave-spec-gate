import { readFileSync } from 'node:fs';
import { parse } from 'yaml';
import { checks } from '../checks/dw101';
import { declaredResponses, diffContracts } from './contract';
import { Harness } from './harness';
import { printSummary, writeEvidence } from './report';
import { checkScope } from './scope';
import { git, gitSafe, loadSpec } from './spec';
import type { CheckStatus, CriterionResult, Evidence, Finding, Spec } from './types';

interface Args {
  spec: string;
  specRef?: string;
  base: string;
  delivery: string;
  runId: string;
  label: string;
  simulated: boolean;
  note: string;
  out: string;
}

function parseArgs(argv: string[]): Args {
  const get = (name: string): string | undefined => {
    const i = argv.indexOf(`--${name}`);
    return i >= 0 ? argv[i + 1] : undefined;
  };
  const runId = get('run-id') ?? 'atual';
  return {
    spec: get('spec') ?? 'specs/DW-101.yaml',
    specRef: get('spec-ref'),
    base: get('base') ?? 'dw-101/spec-freeze',
    delivery: get('delivery') ?? 'HEAD',
    runId,
    label: get('label') ?? 'Execução atual',
    simulated: argv.includes('--simulated'),
    note: get('note') ?? '',
    out: get('out') ?? `evidence/DW-101.${runId}.json`,
  };
}

function blockedCriteria(spec: Spec, reason: string): CriterionResult[] {
  return spec.acceptanceCriteria.map((ac) => ({
    ...ac,
    status: 'BLOCKED' as CheckStatus,
    durationMs: 0,
    expected: ac.then,
    actual: reason,
    steps: [],
  }));
}

function ruleStatus(spec: Spec, criteria: CriterionResult[]): Evidence['rules'] {
  return spec.businessRules.map((rule) => {
    const related = criteria.filter((c) => c.rule === rule.id);
    if (!related.length) {
      return { id: rule.id, text: rule.text, status: 'BLOCKED' as CheckStatus, detail: 'Nenhum critério de aceite cobre esta regra.' };
    }
    const failed = related.filter((c) => c.status === 'FAIL');
    const blocked = related.filter((c) => c.status === 'BLOCKED');
    if (failed.length) {
      return { id: rule.id, text: rule.text, status: 'FAIL' as CheckStatus, detail: `Violada em ${failed.map((c) => c.id).join(', ')}.` };
    }
    if (blocked.length) {
      return { id: rule.id, text: rule.text, status: 'BLOCKED' as CheckStatus, detail: `Não verificada: ${blocked.map((c) => c.id).join(', ')}.` };
    }
    return { id: rule.id, text: rule.text, status: 'PASS' as CheckStatus, detail: `Verificada por ${related.map((c) => c.id).join(', ')}.` };
  });
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));
  const startedAt = new Date();
  const start = Date.now();
  const spec = loadSpec(args.spec, args.specRef);
  const ref = gitSafe(['rev-parse', '--short', 'HEAD']);
  const headBranch = gitSafe(['rev-parse', '--abbrev-ref', 'HEAD']);
  const branch = headBranch === 'HEAD' && args.delivery !== 'HEAD' ? args.delivery : headBranch;

  const base: Evidence = {
    schema: 'spec-gate/evidence@1',
    ticket: spec.ticket,
    title: spec.title,
    run: {
      id: args.runId,
      label: args.label,
      kind: 'delivery',
      ref,
      branch,
      startedAt: startedAt.toISOString(),
      endedAt: '',
      durationMs: 0,
      simulated: args.simulated,
      note: args.note,
    },
    verdict: 'PASS',
    summary: { criteria: spec.acceptanceCriteria.length, passed: 0, failed: 0, blocked: 0, findings: 0 },
    spec: {
      file: args.specRef ? `${args.specRef}:specs/DW-101.yaml` : args.spec,
      version: spec.version,
      status: spec.status,
      frozenAt: spec.frozenAt,
      problem: spec.problem,
      premises: spec.context.premises,
      notInScope: spec.context.notInScope,
      tbds: spec.tbds,
      businessRules: spec.businessRules,
      scope: spec.scope,
    },
    criteria: [],
    contract: { source: spec.contract, delivered: 'GET /openapi.json', status: 'BLOCKED', diffs: [] },
    scopeCheck: { base: args.base, delivery: args.delivery, status: 'BLOCKED', changedFiles: [], outOfScope: [] },
    rules: [],
    findings: [],
    app: { stack: ['NestJS 11', 'TypeScript 5', 'Prisma 6', 'PostgreSQL 16', 'OpenAPI 3.0'], node: process.version, postgres: '' },
  };

  const finish = (ev: Evidence, exitCode: number): never => {
    ev.run.endedAt = new Date().toISOString();
    ev.run.durationMs = Date.now() - start;
    ev.summary.findings = ev.findings.length;
    ev.summary.passed = ev.criteria.filter((c) => c.status === 'PASS').length;
    ev.summary.failed = ev.criteria.filter((c) => c.status === 'FAIL').length;
    ev.summary.blocked = ev.criteria.filter((c) => c.status === 'BLOCKED').length;
    const out = writeEvidence(ev, args.out);
    printSummary(ev);
    console.log(`evidência: ${out}`);
    process.exit(exitCode);
  };

  // Fase 0: nada começa com dúvida aberta. O agente não é chamado, o gate não sobe a aplicação.
  const openTbds = spec.tbds.filter((t) => t.status === 'open');
  if (openTbds.length) {
    base.run.kind = 'pre-check';
    base.verdict = 'BLOCKED';
    base.criteria = blockedCriteria(spec, 'Não executado: a spec ainda tem TBD aberto.');
    base.rules = ruleStatus(spec, base.criteria);
    base.findings = openTbds.map((t): Finding => ({
      id: t.id,
      severity: 'blocker',
      source: 'tbd',
      title: `${t.id} aberto: ${t.question}`,
      detail: 'Decida e registre na spec antes de dirigir o agente. Sem isso, o agente completa a lacuna com palpite.',
      ref: t.id,
    }));
    finish(base, 2);
  }

  const findings: Finding[] = [];

  // Fase 1: escopo. O que a entrega tocou desde o congelamento da spec.
  const scope = checkScope(args.base, args.delivery, spec.scope.allowed, spec.scope.forbidden);
  base.scopeCheck = { ...scope, status: scope.outOfScope.length ? 'FAIL' : 'PASS' };
  for (const file of scope.outOfScope) {
    findings.push({
      id: `escopo:${file}`,
      severity: 'blocker',
      source: 'scope',
      title: `Arquivo fora do escopo: ${file}`,
      detail: 'A nota de implementação lista os caminhos que o agente pode tocar. Este não está na lista.',
      ref: file,
    });
  }

  // Fase 2: aplicação de pé e contrato servido.
  const harness = new Harness();
  await harness.boot();
  try {
    await harness.reset();
    const pg = await harness.db.$queryRawUnsafe<{ version: string }[]>('SELECT version()');
    base.app.postgres = (pg[0]?.version ?? '').replace(/^PostgreSQL /, '').split(' ')[0];

    const specContract = parse(readFileSync(spec.contract, 'utf8'));
    const delivered = await harness.http({ method: 'GET', path: '/openapi.json' });
    const diffs = delivered.status === 200 ? diffContracts(specContract, delivered.body) : [];
    if (delivered.status !== 200) {
      diffs.push({
        kind: 'removed',
        location: 'GET /openapi.json',
        text: `A aplicação não serviu o contrato (HTTP ${delivered.status}).`,
      });
    }
    base.contract = { source: spec.contract, delivered: 'GET /openapi.json', status: diffs.length ? 'FAIL' : 'PASS', diffs };
    for (const d of diffs) {
      findings.push({
        id: `contrato:${d.location}`,
        severity: 'blocker',
        source: 'contract',
        title: d.kind === 'added' ? `Campo ou rota a mais: ${d.location}` : d.kind === 'removed' ? `Falta na entrega: ${d.location}` : `Tipo diferente: ${d.location}`,
        detail: d.text,
        ref: d.location,
      });
    }

    // Fase 3: critérios de aceite executados contra a aplicação entregue.
    const registered = new Set(Object.keys(checks));
    const used = new Set(spec.acceptanceCriteria.map((ac) => ac.check));
    const criteria: CriterionResult[] = [];
    for (const ac of spec.acceptanceCriteria) {
      const check = checks[ac.check];
      if (!check) {
        criteria.push({ ...ac, status: 'BLOCKED', durationMs: 0, expected: ac.then, actual: 'Sem verificação executável para este critério.', steps: [] });
        findings.push({
          id: `cobertura:${ac.id}`,
          severity: 'blocker',
          source: 'coverage',
          title: `${ac.id} não tem verificação executável`,
          detail: `O critério aponta para a verificação ${ac.check}, que não existe no gate.`,
          ref: ac.id,
        });
        continue;
      }
      await harness.reset();
      const t0 = Date.now();
      let result;
      try {
        result = await check(harness);
      } catch (error) {
        result = {
          pass: false,
          expected: ac.then,
          actual: `A verificação quebrou: ${(error as Error).message}`,
          finding: 'A aplicação entregue não respondeu como o contrato exige.',
          steps: [],
        };
      }
      criteria.push({
        ...ac,
        status: result.pass ? 'PASS' : 'FAIL',
        durationMs: Date.now() - t0,
        expected: result.expected,
        actual: result.actual,
        finding: result.finding,
        steps: result.steps,
      });
      if (!result.pass) {
        findings.push({
          id: `criterio:${ac.id}`,
          severity: 'blocker',
          source: 'criterion',
          title: `${ac.id} ${ac.title}: ${result.finding ?? 'critério não atendido'}`,
          detail: `Esperado: ${result.expected}. Obtido: ${result.actual}.`,
          ref: ac.id,
        });
      }
    }
    const declared = declaredResponses(specContract);
    const seen = new Set<string>();
    for (const c of criteria) {
      for (const step of c.steps) {
        const route = step.request.route;
        if (!route) continue;
        const key = `${step.request.method} ${route} > ${step.response.status}`;
        if (declared.has(key) || seen.has(key)) continue;
        seen.add(key);
        const diff = {
          kind: 'added' as const,
          location: key,
          delivered: String(step.response.status),
          text: `A aplicação respondeu ${step.response.status} em ${step.request.method} ${route}, e o contrato não declara esse status.`,
        };
        base.contract.diffs.push(diff);
        base.contract.status = 'FAIL';
        findings.push({
          id: `contrato:${key}`,
          severity: 'blocker',
          source: 'contract',
          title: `Resposta não declarada: ${key}`,
          detail: diff.text,
          ref: key,
        });
      }
    }

    for (const name of registered) {
      if (used.has(name)) continue;
      findings.push({
        id: `orfa:${name}`,
        severity: 'warning',
        source: 'coverage',
        title: `Verificação sem critério: ${name}`,
        detail: 'Esta verificação roda, mas nenhum critério de aceite da spec a pede.',
        ref: name,
      });
    }

    base.criteria = criteria;
    base.rules = ruleStatus(spec, criteria);
  } finally {
    await harness.close();
  }

  base.findings = findings;
  base.verdict = findings.some((f) => f.severity === 'blocker') ? 'FAIL' : 'PASS';
  finish(base, base.verdict === 'PASS' ? 0 : 1);
}

main().catch((error) => {
  console.error('gate falhou ao executar:', error);
  process.exit(3);
});
