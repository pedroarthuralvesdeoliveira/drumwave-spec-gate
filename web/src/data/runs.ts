import tbdAberto from './DW-101.tbd-aberto.json';
import alinhada from './DW-101.alinhada.json';
import desviada from './DW-101.desviada.json';
import type { Evidence } from '../types';

/**
 * As três evidências são importadas direto do código: o painel abre sem
 * servidor de API e sem nenhuma carga de rede.
 *
 * A ordem é a ordem de leitura: o rascunho que bloqueia, a entrega que passa,
 * a entrega que desvia.
 */
export const runs: Evidence[] = [
  tbdAberto as unknown as Evidence,
  alinhada as unknown as Evidence,
  desviada as unknown as Evidence,
];

/** A entrega desviada é o que melhor mostra o gate trabalhando. */
export const defaultRunId = 'desviada';

export const REPO_URL = 'https://github.com/pedroarthuralvesdeoliveira/drumwave-spec-gate';
