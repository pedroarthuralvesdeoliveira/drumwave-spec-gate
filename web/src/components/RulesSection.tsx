import type { Evidence } from '../types';
import { statusTone } from '../format';
import { StatusChip, SubSection } from '../ui';

export function RulesSection({ run }: { run: Evidence }) {
  const failed = run.rules.filter((rule) => rule.status === 'FAIL').length;

  return (
    <SubSection
      id="regras"
      title="Regras de negócio"
      count={failed > 0 ? `${failed} violada${failed > 1 ? 's' : ''}` : 'nenhuma violada'}
    >
      <table className="data-table rules-table">
        <caption className="sr-only">Regras de negócio da spec e o status de cada uma</caption>
        <thead>
          <tr>
            <th scope="col">Regra</th>
            <th scope="col">Status</th>
            <th scope="col">Como foi verificada</th>
          </tr>
        </thead>
        <tbody>
          {run.rules.map((rule) => (
            <tr key={rule.id} className={`rule-row rule-row-${statusTone[rule.status]}`}>
              <th scope="row" data-label="Regra">
                <code className="rule-id">{rule.id}</code>
                <span className="rule-text">{rule.text}</span>
              </th>
              <td data-label="Status">
                <StatusChip status={rule.status} />
              </td>
              <td data-label="Como foi verificada">{rule.detail}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </SubSection>
  );
}
