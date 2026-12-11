import type { Evidence } from '../types';
import { countBlockers, countWarnings, formatDuration, runKindLabel, statusTone, verdictLabel } from '../format';
import { VerdictBadge } from '../ui';

interface RunCardsProps {
  runs: Evidence[];
  selectedId: string;
  onSelect: (id: string) => void;
}

export function RunCards({ runs, selectedId, onSelect }: RunCardsProps) {
  return (
    <section className="section" id="execucoes" aria-labelledby="execucoes-title">
      <div className="section-head">
        <h2 className="section-title" id="execucoes-title">
          Três execuções do gate
        </h2>
        <p className="section-lead">
          Mesmo ticket, três momentos. Clique em um cartão para ver a evidência completa dele.
        </p>
      </div>

      <div className="run-cards" role="group" aria-label="Execuções do gate">
        {runs.map((run) => {
          const selected = run.run.id === selectedId;
          const blockers = countBlockers(run.findings);
          const warnings = countWarnings(run.findings);
          return (
            <button
              key={run.run.id}
              type="button"
              className={`run-card run-card-${statusTone[run.verdict]}${selected ? ' is-selected' : ''}`}
              aria-pressed={selected}
              onClick={() => onSelect(run.run.id)}
            >
              <span className="run-card-top">
                <VerdictBadge verdict={run.verdict} />
                <span className="run-card-selected" aria-hidden="true">
                  {selected ? 'Em leitura' : 'Ver evidência'}
                </span>
              </span>

              <span className="run-card-label">{run.run.label}</span>
              <span className="run-card-kind">{runKindLabel[run.run.kind]}</span>

              <span className="run-card-strip" aria-hidden="true">
                {run.criteria.map((criterion) => (
                  <span
                    key={criterion.id}
                    className={`strip-cell strip-cell-${statusTone[criterion.status]}`}
                  />
                ))}
              </span>

              <span className="run-card-metrics">
                <span className="metric">
                  <span className="metric-value">
                    {run.summary.passed}
                    <span className="metric-total">/{run.summary.criteria}</span>
                  </span>
                  <span className="metric-label">critérios aprovados</span>
                </span>
                <span className="metric">
                  <span className={`metric-value${blockers > 0 ? ' metric-value-bad' : ''}`}>
                    {blockers}
                  </span>
                  <span className="metric-label">
                    {blockers === 1 ? 'bloqueio' : 'bloqueios'}
                    {warnings > 0 ? ` · ${warnings} aviso${warnings > 1 ? 's' : ''}` : ''}
                  </span>
                </span>
                <span className="metric">
                  <span className="metric-value">{formatDuration(run.run.durationMs)}</span>
                  <span className="metric-label">duração</span>
                </span>
              </span>

              <span className="run-card-foot">
                <span className="sr-only">Veredito: </span>
                {verdictLabel[run.verdict]} · branch <code>{run.run.branch}</code>
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
