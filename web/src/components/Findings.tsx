import { useMemo } from 'react';
import type { Evidence, Finding, FindingSource } from '../types';
import { sourceLabel, sourceOrder } from '../format';
import { EmptyNote, SubSection } from '../ui';

interface FindingsProps {
  run: Evidence;
  onOpenCriterion: (criterionId: string) => void;
}

/** Uma frase por grupo, para quem lê sem contexto. */
const groupHint: Record<FindingSource, string> = {
  tbd: 'A spec ainda tem decisão pendente. O gate para antes de o agente escrever código.',
  contract: 'A entrega mudou rota, status ou campo que a spec tinha congelado.',
  criterion: 'Um critério de aceite não passou. O esperado e o obtido estão na tabela abaixo.',
  scope: 'A entrega mexeu em arquivo que a spec não autorizava.',
  coverage: 'Uma regra de negócio ficou sem critério de aceite que a verifique.',
};

function isCriterionRef(ref: string | undefined, run: Evidence): boolean {
  return !!ref && run.criteria.some((criterion) => criterion.id === ref);
}

export function Findings({ run, onOpenCriterion }: FindingsProps) {
  const groups = useMemo(() => {
    const bySource = new Map<FindingSource, Finding[]>();
    for (const finding of run.findings) {
      const list = bySource.get(finding.source) ?? [];
      list.push(finding);
      bySource.set(finding.source, list);
    }
    return sourceOrder
      .filter((source) => bySource.has(source))
      .map((source) => ({ source, findings: bySource.get(source) as Finding[] }));
  }, [run.findings]);

  const count = run.findings.length;

  return (
    <SubSection
      id="achados"
      title="O que o gate pegou"
      count={count === 0 ? 'nenhum achado' : `${count} ${count === 1 ? 'achado' : 'achados'}`}
    >
      {groups.length === 0 ? (
        <EmptyNote>
          Nenhum achado: escopo, contrato e os nove critérios de aceite bateram com a spec congelada.
        </EmptyNote>
      ) : (
        <div className="finding-groups">
          {groups.map((group) => (
            <div className="finding-group" key={group.source}>
              <h4 className="finding-group-title">
                {sourceLabel[group.source]}
                <span className="finding-group-count">{group.findings.length}</span>
              </h4>
              <p className="finding-group-hint">{groupHint[group.source]}</p>
              <ul className="finding-list">
                {group.findings.map((finding) => (
                  <li
                    key={finding.id}
                    className={`finding finding-${finding.severity}`}
                  >
                    <p className="finding-head">
                      <span className={`sev sev-${finding.severity}`}>
                        {finding.severity === 'blocker' ? 'Bloqueio' : 'Aviso'}
                      </span>
                      <span className="finding-title">{finding.title}</span>
                    </p>
                    <p className="finding-detail">{finding.detail}</p>
                    {finding.ref ? (
                      <p className="finding-ref">
                        {isCriterionRef(finding.ref, run) ? (
                          <button
                            type="button"
                            className="link-button"
                            onClick={() => onOpenCriterion(finding.ref as string)}
                          >
                            Abrir {finding.ref} na tabela de critérios
                          </button>
                        ) : (
                          <span className="ref-plain">
                            Referência: <code>{finding.ref}</code>
                          </span>
                        )}
                      </p>
                    ) : null}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </SubSection>
  );
}
