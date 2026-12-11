import type { CriterionResult, Evidence } from '../types';
import { shortLabel, statusTone } from '../format';
import { Mark } from '../ui';

interface ComparisonProps {
  runs: Evidence[];
  selectedId: string;
  onSelect: (id: string) => void;
}

interface MatrixRow {
  id: string;
  title: string;
  rule: string;
  cells: CriterionResult[];
}

export function Comparison({ runs, selectedId, onSelect }: ComparisonProps) {
  const base = runs[0].criteria;
  const rows: MatrixRow[] = base.map((criterion, index) => ({
    id: criterion.id,
    title: criterion.title,
    rule: criterion.rule,
    cells: runs.map((run) => run.criteria[index]),
  }));

  return (
    <section className="section" id="comparacao" aria-labelledby="comparacao-title">
      <div className="section-head">
        <h2 className="section-title" id="comparacao-title">
          Comparação critério a critério
        </h2>
        <p className="section-lead">
          Os nove critérios de aceite nas três execuções. A coluna destacada é a execução em leitura.
        </p>
        <p className="matrix-hint">Deslize a tabela para o lado para ver as três execuções.</p>
      </div>

      <div className="matrix" role="table" aria-label="Critérios de aceite por execução">
        <div className="matrix-row matrix-row-head" role="row">
          <div className="matrix-criterion matrix-head-cell" role="columnheader">
            Critério de aceite
          </div>
          {runs.map((run) => (
            <div
              key={run.run.id}
              role="columnheader"
              className={`matrix-cell matrix-head-cell${run.run.id === selectedId ? ' is-selected' : ''}`}
            >
              <button
                type="button"
                className="matrix-head-button"
                aria-pressed={run.run.id === selectedId}
                onClick={() => onSelect(run.run.id)}
              >
                <span className={`dot dot-${statusTone[run.verdict]}`} aria-hidden="true" />
                {shortLabel[run.run.id] ?? run.run.label}
              </button>
            </div>
          ))}
        </div>

        {rows.map((row) => (
          <div className="matrix-row" role="row" key={row.id}>
            <div className="matrix-criterion" role="rowheader">
              <code className="matrix-id">{row.id}</code>
              <span className="matrix-title">{row.title}</span>
              <span className="matrix-rule">{row.rule}</span>
            </div>
            {row.cells.map((cell, index) => (
              <div
                key={runs[index].run.id}
                role="cell"
                className={`matrix-cell matrix-cell-${statusTone[cell.status]}${
                  runs[index].run.id === selectedId ? ' is-selected' : ''
                }`}
              >
                <span className="matrix-cell-label" aria-hidden="true">
                  {shortLabel[runs[index].run.id] ?? runs[index].run.label}
                </span>
                <Mark status={cell.status} />
                {cell.status === 'BLOCKED' ? (
                  <span className="matrix-cell-note">não executado</span>
                ) : null}
              </div>
            ))}
          </div>
        ))}

        <div className="matrix-row matrix-row-foot" role="row">
          <div className="matrix-criterion matrix-foot-label" role="rowheader">
            Aprovados
          </div>
          {runs.map((run) => (
            <div
              key={run.run.id}
              role="cell"
              className={`matrix-cell matrix-foot-cell${run.run.id === selectedId ? ' is-selected' : ''}`}
            >
              <span className="matrix-cell-label" aria-hidden="true">
                {shortLabel[run.run.id] ?? run.run.label}
              </span>
              <strong>
                {run.summary.passed}/{run.summary.criteria}
              </strong>
            </div>
          ))}
        </div>
      </div>

      <p className="matrix-legend">
        <span className="legend-item">
          <Mark status="PASS" /> aprovado
        </span>
        <span className="legend-item">
          <Mark status="FAIL" /> reprovado
        </span>
        <span className="legend-item">
          <Mark status="BLOCKED" /> não executado
        </span>
      </p>
    </section>
  );
}
