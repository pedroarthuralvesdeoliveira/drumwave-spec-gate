export type TbdStatus = 'open' | 'resolved';

export interface Tbd {
  id: string;
  question: string;
  status: TbdStatus;
  decision?: string;
  decidedBy?: string;
  issue?: number;
}

export interface AcceptanceCriterion {
  id: string;
  title: string;
  rule: string;
  check: string;
  given: string;
  when: string;
  then: string;
}

export interface BusinessRule {
  id: string;
  text: string;
}

export interface Spec {
  ticket: string;
  title: string;
  version: number;
  status: 'draft' | 'frozen';
  frozenAt: string | null;
  context: { source: string; premises: string[]; notInScope: string[] };
  problem: string;
  tbds: Tbd[];
  businessRules: BusinessRule[];
  contract: string;
  scope: { allowed: string[]; forbidden: string[] };
  acceptanceCriteria: AcceptanceCriterion[];
}

export type Verdict = 'PASS' | 'FAIL' | 'BLOCKED';
export type CheckStatus = 'PASS' | 'FAIL' | 'BLOCKED';

export interface HttpStep {
  label: string;
  request: { method: string; path: string; route?: string; headers?: Record<string, string>; body?: unknown };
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

export interface Finding {
  id: string;
  severity: 'blocker' | 'warning';
  source: 'tbd' | 'contract' | 'criterion' | 'scope' | 'coverage';
  title: string;
  detail: string;
  ref?: string;
}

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
    premises: string[];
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
