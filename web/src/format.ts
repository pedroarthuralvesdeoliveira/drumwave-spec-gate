import type { CheckStatus, FindingSource, Premise, Verdict } from './types';

export function formatDuration(ms: number): string {
  if (ms < 1000) return `${ms} ms`;
  const seconds = ms / 1000;
  return `${seconds.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} s`;
}

/** Instante em UTC, sem ambiguidade de fuso: `11/12/2026 19:30:24 UTC`. */
export function formatInstant(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const pad = (n: number) => String(n).padStart(2, '0');
  const d = `${pad(date.getUTCDate())}/${pad(date.getUTCMonth() + 1)}/${date.getUTCFullYear()}`;
  const t = `${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())}:${pad(date.getUTCSeconds())}`;
  return `${d} ${t} UTC`;
}

export function formatDate(iso: string | null): string {
  if (!iso) return 'não congelada';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(date.getUTCDate())}/${pad(date.getUTCMonth() + 1)}/${date.getUTCFullYear()}`;
}

export const verdictLabel: Record<Verdict, string> = {
  PASS: 'Aprovada',
  FAIL: 'Reprovada',
  BLOCKED: 'Bloqueada',
};

export const statusLabel: Record<CheckStatus, string> = {
  PASS: 'Aprovado',
  FAIL: 'Reprovado',
  BLOCKED: 'Bloqueado',
};

/** Marcas pedidas para a matriz: ✓ aprovado, ✗ reprovado, • não executado. */
export const statusMark: Record<CheckStatus, string> = {
  PASS: '✓',
  FAIL: '✗',
  BLOCKED: '•',
};

export const statusTone: Record<CheckStatus, 'pass' | 'fail' | 'blocked'> = {
  PASS: 'pass',
  FAIL: 'fail',
  BLOCKED: 'blocked',
};

export const sourceLabel: Record<FindingSource, string> = {
  tbd: 'TBD aberto na spec',
  contract: 'Contrato',
  criterion: 'Critério de aceite',
  scope: 'Escopo',
  coverage: 'Cobertura',
};

export const sourceOrder: FindingSource[] = ['tbd', 'contract', 'criterion', 'scope', 'coverage'];

export const diffKindLabel: Record<'added' | 'removed' | 'changed', string> = {
  added: 'Adicionado',
  removed: 'Removido',
  changed: 'Alterado',
};

export const runKindLabel: Record<'pre-check' | 'delivery', string> = {
  'pre-check': 'Pré-checagem da spec',
  delivery: 'Entrega de agente',
};

/** Rótulo curto para a coluna da matriz e para o cartão em telas estreitas. */
export const shortLabel: Record<string, string> = {
  'tbd-aberto': 'Rascunho',
  alinhada: 'Alinhada',
  desviada: 'Desviada',
};

/** Premissas chegam como string ou como objeto de uma chave. */
export function premiseParts(premise: Premise): { claim: string; complement?: string } {
  if (typeof premise === 'string') return { claim: premise };
  const [claim, complement] = Object.entries(premise)[0] ?? ['', undefined];
  return { claim, complement };
}

export function countBlockers(findings: { severity: 'blocker' | 'warning' }[]): number {
  return findings.filter((finding) => finding.severity === 'blocker').length;
}

export function countWarnings(findings: { severity: 'blocker' | 'warning' }[]): number {
  return findings.filter((finding) => finding.severity === 'warning').length;
}
