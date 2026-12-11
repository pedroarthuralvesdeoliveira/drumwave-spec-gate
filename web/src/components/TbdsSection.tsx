import type { Evidence } from '../types';
import { REPO_URL } from '../data/runs';
import { SubSection } from '../ui';

export function TbdsSection({ run }: { run: Evidence }) {
  const open = run.spec.tbds.filter((tbd) => tbd.status === 'open').length;

  return (
    <SubSection
      id="tbds"
      title="TBDs da spec"
      count={open > 0 ? `${open} ${open === 1 ? 'aberto' : 'abertos'}` : 'todos decididos'}
    >
      <ul className="tbd-list">
        {run.spec.tbds.map((tbd) => (
          <li key={tbd.id} className={`tbd tbd-${tbd.status}`}>
            <p className="tbd-head">
              <code className="tbd-id">{tbd.id}</code>
              <span className={`tbd-status tbd-status-${tbd.status}`}>
                {tbd.status === 'open' ? 'Aberto' : 'Decidido'}
              </span>
              {tbd.issue ? (
                <a
                  className="tbd-issue"
                  href={`${REPO_URL}/issues/${tbd.issue}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  issue #{tbd.issue}
                </a>
              ) : null}
            </p>
            <p className="tbd-question">{tbd.question}</p>
            {tbd.decision ? (
              <p className="tbd-decision">
                <span className="tbd-decision-key">Decisão</span>
                {tbd.decision}
              </p>
            ) : (
              <p className="tbd-decision tbd-decision-empty">
                Sem decisão registrada: o gate bloqueia a entrega.
              </p>
            )}
            {tbd.decidedBy ? <p className="tbd-by">Decidido por: {tbd.decidedBy}</p> : null}
          </li>
        ))}
      </ul>
    </SubSection>
  );
}
