import { git } from './spec';

export interface ScopeResult {
  base: string;
  delivery: string;
  changedFiles: string[];
  outOfScope: string[];
}

function globToRegex(pattern: string): RegExp {
  // "**/" vira "(?:.*/)?" (zero ou mais pastas), "**" vira ".*" e "*" vira "[^/]*".
  const escaped = pattern.replace(/[.+^${}()|[\]\\]/g, '\\$&');
  const marked = escaped.replace(/\*\*\//g, '\u0001').replace(/\*\*/g, '\u0000').replace(/\*/g, '[^/]*');
  return new RegExp(`^${marked.replace(/\u0001/g, '(?:.*/)?').replace(/\u0000/g, '.*')}$`);
}

export function matchesAny(file: string, patterns: string[]): boolean {
  return patterns.some((p) => globToRegex(p).test(file));
}

/** Resolve um ref local; em clone novo, a entrega só existe como origin/<branch>. */
export function resolveRef(ref: string): string {
  for (const candidate of ref.startsWith('origin/') ? [ref] : [ref, `origin/${ref}`]) {
    try {
      git(['rev-parse', '--verify', `${candidate}^{commit}`]);
      return candidate;
    } catch {
      /* tenta o próximo */
    }
  }
  throw new Error(`Não encontrei o ref ${ref}. Rode git fetch --all.`);
}

/**
 * Compara os arquivos que a entrega tocou com o escopo da spec.
 * A base é a tag de congelamento da spec: o que o agente podia tocar está na nota de implementação.
 */
export function checkScope(base: string, delivery: string, allowed: string[], forbidden: string[]): ScopeResult {
  const diff = git(['diff', '--name-only', `${resolveRef(base)}..${resolveRef(delivery)}`]);
  const changedFiles = diff ? diff.split('\n').filter(Boolean) : [];
  const outOfScope = changedFiles.filter((f) => !matchesAny(f, allowed) || matchesAny(f, forbidden));
  return { base, delivery, changedFiles, outOfScope };
}
