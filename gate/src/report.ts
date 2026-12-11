import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import type { Evidence } from './types';

const ICON = { PASS: '✓', FAIL: '✗', BLOCKED: '•' } as const;

export function writeEvidence(ev: Evidence, outFile: string): string {
  const target = resolve(outFile);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, JSON.stringify(ev, null, 2) + '\n', 'utf8');
  return target;
}

export function printSummary(ev: Evidence): void {
  const line = '─'.repeat(72);
  console.log(line);
  console.log(`Gate ${ev.ticket} · ${ev.run.label} · ${ev.run.branch}@${ev.run.ref}`);
  console.log(line);
  for (const c of ev.criteria) {
    const mark = c.status === 'FAIL' ? '✗' : c.status === 'PASS' ? '✓' : '•';
    console.log(`${mark} ${c.id}  ${c.title.padEnd(36)} ${c.status.padEnd(8)} ${c.durationMs} ms`);
    if (c.status === 'FAIL') console.log(`      esperado: ${c.expected}\n      obtido:   ${c.actual}`);
  }
  console.log(line);
  console.log(`contrato: ${ev.contract.status}${ev.contract.diffs.length ? ` (${ev.contract.diffs.length} desvio(s))` : ''}`);
  for (const d of ev.contract.diffs) console.log(`  ${ICON.FAIL} ${d.text}`);
  console.log(`escopo:   ${ev.scopeCheck.status}${ev.scopeCheck.outOfScope.length ? ` (${ev.scopeCheck.outOfScope.length} arquivo(s) fora do escopo)` : ''}`);
  for (const f of ev.scopeCheck.outOfScope) console.log(`  ✗ ${f}`);
  console.log(line);
  if (ev.findings.length) {
    console.log(`${ev.findings.length} bloqueio(s):`);
    for (const f of ev.findings) console.log(`  ${f.severity === 'blocker' ? '✗' : '!'} [${f.source}] ${f.title}`);
    console.log(line);
  }
  console.log(`veredito: ${ev.verdict} · ${ev.summary.passed}/${ev.summary.criteria} critérios · ${ev.run.durationMs} ms`);
  console.log(line);
}
