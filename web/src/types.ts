/**
 * Espelho de `gate/src/types.ts` (interface `Evidence`).
 *
 * O painel não importa o gate: o build do Vite fica restrito a `web/` e as
 * evidências entram no bundle como JSON estático. Qualquer mudança no gate
 * precisa ser replicada aqui.
 */

export type TbdStatus = 'open' | 'resolved';

export interface Tbd {
  id: string;
  question: string;
  status: TbdStatus;
  decision?: string;
  decidedBy?: string;
  issue?: number;
}

export interface BusinessRule {
  id: string;
  text: string;
}

export type Verdict = 'PASS' | 'FAIL' | 'BLOCKED';
export type CheckStatus = 'PASS' | 'FAIL' | 'BLOCKED';

export interface HttpStep {
  label: string;
  request: {
    method: string;
    path: string;
    route?: string;
    headers?: Record<string, string>;
    body?: unknown;
  };
  response: { status: number; body: unknown };
}

export interface CriterionResult {
  id: string;
  title: string;
  rule: string;
  check: string;
  given: string;
  when: string;
  then: string;
  status: CheckStatus;
  durationMs: number;
  expected: string;
  actual: string;
  finding?: string;
  steps: HttpStep[];
}

export interface ContractDiff {
  kind: 'added' | 'removed' | 'changed';
  location: string;
  spec?: string;
  delivered?: string;
  text: string;
}

export type FindingSource = 'tbd' | 'contract' | 'criterion' | 'scope' | 'coverage';

export interface Finding {
  id: string;
  severity: 'blocker' | 'warning';
  source: FindingSource;
  title: string;
  detail: string;
  ref?: string;
}

/**
 * A evidência traz uma premissa como objeto `{ "afirmação": "complemento" }`
 * em vez de string. O tipo do gate diz `string[]`; aqui o painel aceita os dois
 * formatos para não quebrar com o JSON real.
 */
export type Premise = string | Record<string, string>;

export interface Evidence {
  schema: 'spec-gate/evidence@1';
  ticket: string;
  title: string;
  run: {
    id: string;
    label: string;
    kind: 'pre-check' | 'delivery';
    ref: string;
    branch: string;
    startedAt: string;
    endedAt: string;
    durationMs: number;
    simulated: boolean;
    note: string;
  };
  verdict: Verdict;
  summary: { criteria: number; passed: number; failed: number; blocked: number; findings: number };
  spec: {
    file: string;
    version: number;
    status: string;
    frozenAt: string | null;
    problem: string;
    premises: Premise[];
    notInScope: string[];
    tbds: Tbd[];
    businessRules: BusinessRule[];
    scope: { allowed: string[]; forbidden: string[] };
  };
  criteria: CriterionResult[];
  contract: {
    source: string;
    delivered: string;
    status: CheckStatus;
    diffs: ContractDiff[];
  };
  scopeCheck: {
    base: string;
    delivery: string;
    status: CheckStatus;
    changedFiles: string[];
    outOfScope: string[];
  };
  rules: { id: string; text: string; status: CheckStatus; detail: string }[];
  findings: Finding[];
  app: { stack: string[]; node: string; postgres: string };
}
