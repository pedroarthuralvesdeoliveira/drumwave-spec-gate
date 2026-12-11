import type { Evidence } from '../types';
import { diffKindLabel } from '../format';
import { EmptyNote, StatusChip, SubSection } from '../ui';

export function ContractSection({ run }: { run: Evidence }) {
  const { contract } = run;
  const diffs = contract.diffs;

  return (
    <SubSection
      id="contrato"
      title="Contrato"
      count={diffs.length === 0 ? 'sem desvio' : `${diffs.length} ${diffs.length === 1 ? 'desvio' : 'desvios'}`}
    >
      <dl className="pair-list">
        <div>
          <dt>Contrato congelado</dt>
          <dd>
            <code>{contract.source}</code>
          </dd>
        </div>
        <div>
          <dt>Entregue</dt>
          <dd>
            <code>{contract.delivered}</code>
          </dd>
        </div>
        <div>
          <dt>Status</dt>
          <dd>
            <StatusChip status={contract.status} />
          </dd>
        </div>
      </dl>

      {diffs.length > 0 ? (
        <table className="data-table">
          <caption className="sr-only">Desvios entre o contrato congelado e o contrato entregue</caption>
          <thead>
            <tr>
              <th scope="col">Tipo</th>
              <th scope="col">Local</th>
              <th scope="col">Na spec</th>
              <th scope="col">Entregue</th>
              <th scope="col">O que significa</th>
            </tr>
          </thead>
          <tbody>
            {diffs.map((diff) => (
              <tr key={`${diff.kind}-${diff.location}`}>
                <td data-label="Tipo">
                  <span className={`diff-kind diff-kind-${diff.kind}`}>{diffKindLabel[diff.kind]}</span>
                </td>
                <td data-label="Local">
                  <code className="wrap-code">{diff.location}</code>
                </td>
                <td data-label="Na spec">
                  {diff.spec ? <code className="wrap-code">{diff.spec}</code> : <span className="dash">ausente</span>}
                </td>
                <td data-label="Entregue">
                  {diff.delivered ? <code className="wrap-code">{diff.delivered}</code> : <span className="dash">ausente</span>}
                </td>
                <td data-label="O que significa">{diff.text}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : contract.status === 'BLOCKED' ? (
        <EmptyNote>
          Contrato não conferido: a spec ainda tem TBD aberto e o gate não subiu a aplicação.
        </EmptyNote>
      ) : (
        <EmptyNote>
          Nenhum desvio: rota, status e campo da entrega batem com o contrato congelado.
        </EmptyNote>
      )}
    </SubSection>
  );
}
