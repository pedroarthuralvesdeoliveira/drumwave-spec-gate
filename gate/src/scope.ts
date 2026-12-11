import { git } from './spec';

export interface ScopeResult {
  base: string;
  delivery: string;
  changedFiles: string[];
  outOfScope: string[];
}

function globToRegex(pattern: string): RegExp {
  const escaped = pattern
    .replace(/[.+^${}()|[\]\\]/g, '\\$&')
    .replace(/\*\*\//g, '(?:.*/)?')
    .replace(/\*\*/g, '.*')
    .replace(/\*/g, '[^/]*');
  return new RegExp(`^${escaped}$`);
}

export function matchesAny(file: string, patterns: string[]): boolean {
  return patterns.some((p) => globToRegex(p).test(file));
}

/**
 * Compara os arquivos que a entrega tocou com o escopo da spec.
 * A base é a tag de congelamento da spec: o que o agente podia tocar está na nota de implementação.
 */
export function checkScope(base: string, delivery: string, allowed: string[], forbidden: string[]): ScopeResult {
  const diff = git(['diff', '--name-only', `${base}..${delivery}`]);
  const changedFiles = diff ? diff.split('\n').filter(Boolean) : [];
  const outOfScope = changedFiles.filter((f) => !matchesAny(f, allowed) || matchesAny(f, forbidden));
  return { base, delivery, changedFiles, outOfScope };
}
