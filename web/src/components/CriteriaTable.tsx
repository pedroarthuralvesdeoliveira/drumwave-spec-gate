import type { CriterionResult, Evidence } from '../types';
import { formatDuration, statusTone } from '../format';
import { HttpSteps } from './HttpSteps';
import { Mark, StatusChip, SubSection } from '../ui';

interface CriteriaTableProps {
  run: Evidence;
  expanded: Record<string, boolean>;
  onToggle: (id: string) => void;
  onExpandAll: (open: boolean) => void;
}

export function CriteriaTable({ run, expanded, onToggle, onExpandAll }: CriteriaTableProps) {
  const openCount = run.criteria.filter((criterion) => expanded[criterion.id]).length;
  const allOpen = openCount === run.criteria.length;

  return (
    <SubSection
      id="criterios"
      title="Critérios de aceite"
      count={`${run.summary.passed}/${run.summary.criteria} aprovados`}
    >
      <div className="table-toolbar">
        <p className="table-hint">
          Cada linha abre o given/when/then do critério e os passos HTTP que o gate executou.
        </p>
        <button
          type="button"
          className="ghost-button"
          onClick={() => onExpandAll(!allOpen)}
          aria-expanded={allOpen}
        >
          {allOpen ? 'Recolher tudo' : 'Expandir tudo'}
        </button>
      </div>

      <table className="criteria-table">
        <caption className="sr-only">
          Critérios de aceite da execução {run.run.label}, com status e, quando reprovado, o
          esperado e o obtido.
        </caption>
        <thead>
          <tr>
            <th scope="col" className="col-id">
              Critério
            </th>
            <th scope="col" className="col-status">
              Status
            </th>
            <th scope="col" className="col-expected">
              Esperado
            </th>
            <th scope="col" className="col-actual">
              Obtido
            </th>
          </tr>
        </thead>
        <tbody>
          {run.criteria.map((criterion) => (
            <CriterionRows
              key={criterion.id}
              criterion={criterion}
              open={!!expanded[criterion.id]}
              onToggle={onToggle}
            />
          ))}
        </tbody>
      </table>
    </SubSection>
  );
}

function CriterionRows({
  criterion,
  open,
  onToggle,
}: {
  criterion: CriterionResult;
  open: boolean;
  onToggle: (id: string) => void;
}) {
  const detailId = `detalhe-${criterion.id}`;
  const tone = statusTone[criterion.status];
  const failed = criterion.status === 'FAIL';

  return (
    <>
      <tr className={`criterion-row criterion-row-${tone}${open ? ' is-open' : ''}`}>
        <th scope="row" className="col-id" data-label="Critério">
          <button
            type="button"
            className="criterion-toggle"
            aria-expanded={open}
            aria-controls={detailId}
            onClick={() => onToggle(criterion.id)}
          >
            <span className="toggle-caret" aria-hidden="true">
              {open ? '▾' : '▸'}
            </span>
            <code className="criterion-id">{criterion.id}</code>
            <span className="criterion-title">{criterion.title}</span>
          </button>
        </th>
        <td className="col-status" data-label="Status">
          <StatusChip status={criterion.status} />
          <span className="criterion-duration">{formatDuration(criterion.durationMs)}</span>
        </td>
        <td className="col-expected" data-label="Esperado">
          {failed ? <span className="expected-text">{criterion.expected}</span> : <span className="dash">—</span>}
        </td>
        <td className="col-actual" data-label="Obtido">
          {failed ? <span className="actual-text">{criterion.actual}</span> : <span className="dash">—</span>}
        </td>
      </tr>
      <tr className={`criterion-detail-row criterion-detail-${tone}`} id={detailId} hidden={!open}>
        <td colSpan={4} className="criterion-detail-cell">
          <div className="criterion-detail">
            <div className="gwt">
              <div className="gwt-item">
                <span className="gwt-key">Dado</span>
                <span className="gwt-text">{criterion.given}</span>
              </div>
              <div className="gwt-item">
                <span className="gwt-key">Quando</span>
                <span className="gwt-text">{criterion.when}</span>
              </div>
              <div className="gwt-item">
                <span className="gwt-key">Então</span>
                <span className="gwt-text">{criterion.then}</span>
              </div>
            </div>

            <dl className="criterion-facts">
              <div>
                <dt>Regra de negócio</dt>
                <dd>{criterion.rule}</dd>
              </div>
              <div>
                <dt>Checagem</dt>
                <dd>
                  <code>{criterion.check}</code>
                </dd>
              </div>
              <div>
                <dt>Esperado</dt>
                <dd>{criterion.expected}</dd>
              </div>
              <div>
                <dt>Obtido</dt>
                <dd className={failed ? 'fact-bad' : undefined}>
                  <Mark status={criterion.status} /> {criterion.actual}
                </dd>
              </div>
              {criterion.finding ? (
                <div className="fact-wide">
                  <dt>Achado</dt>
                  <dd>{criterion.finding}</dd>
                </div>
              ) : null}
            </dl>

            <HttpSteps steps={criterion.steps} />
          </div>
        </td>
      </tr>
    </>
  );
}
