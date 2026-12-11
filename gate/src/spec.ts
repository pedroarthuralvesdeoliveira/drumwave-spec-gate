import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parse } from 'yaml';
import type { Spec } from './types';

const SPEC_PATH = 'specs/DW-101.yaml';

export function loadSpec(specFile: string, specRef?: string): Spec {
  const raw = specRef ? gitShow(specRef, SPEC_PATH) : readFileSync(resolve(specFile), 'utf8');
  const spec = parse(raw) as Spec;
  for (const key of ['ticket', 'title', 'problem', 'tbds', 'businessRules', 'contract', 'scope', 'acceptanceCriteria'] as const) {
    if (!(key in spec)) throw new Error(`spec inválida: campo ${key} ausente`);
  }
  return spec;
}

export function gitShow(ref: string, path: string): string {
  return execFileSync('git', ['show', `${ref}:${path}`], { encoding: 'utf8' });
}

export function git(args: string[]): string {
  return execFileSync('git', args, { encoding: 'utf8' }).trim();
}

export function gitSafe(args: string[]): string {
  try {
    return git(args);
  } catch {
    return '';
  }
}
