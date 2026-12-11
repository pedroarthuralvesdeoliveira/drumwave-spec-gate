import type { Evidence } from '../types';
import { EmptyNote, StatusChip, SubSection } from '../ui';

export function ScopeSection({ run }: { run: Evidence }) {
  const { scopeCheck, spec } = run;
  const blocked = scopeCheck.status === 'BLOCKED';

  return (
    <SubSection
      id="escopo"
      title="Escopo"
      count={
        scopeCheck.outOfScope.length > 0
          ? `${scopeCheck.outOfScope.length} fora do escopo`
          : 'nenhum arquivo fora do escopo'
      }
    >
      <dl className="pair-list">
        <div>
          <dt>Base</dt>
          <dd>
            <code>{scopeCheck.base}</code>
          </dd>
        </div>
        <div>
          <dt>Entrega</dt>
          <dd>
            <code>{scopeCheck.delivery}</code>
          </dd>
        </div>
        <div>
          <dt>Status</dt>
          <dd>
            <StatusChip status={scopeCheck.status} />
          </dd>
        </div>
      </dl>

      <div className="scope-grid">
        <div className="scope-box">
          <h4 className="scope-box-title">Permitido pela spec</h4>
          <ul className="pattern-list">
            {spec.scope.allowed.map((pattern) => (
              <li key={pattern}>
                <code>{pattern}</code>
              </li>
            ))}
          </ul>
        </div>
        <div className="scope-box">
          <h4 className="scope-box-title">Proibido pela spec</h4>
          <ul className="pattern-list">
            {spec.scope.forbidden.map((pattern) => (
              <li key={pattern}>
                <code>{pattern}</code>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {blocked ? (
        <EmptyNote>
          Diff não conferido: a spec ainda tem TBD aberto e o gate não subiu a aplicação.
        </EmptyNote>
      ) : (
        <div className="scope-files">
          <h4 className="scope-box-title">
            Arquivos alterados <span className="count-pill">{scopeCheck.changedFiles.length}</span>
          </h4>
          {scopeCheck.changedFiles.length === 0 ? (
            <EmptyNote>Nenhum arquivo alterado.</EmptyNote>
          ) : (
            <ul className="file-list">
              {scopeCheck.changedFiles.map((file) => (
                <li key={file}>
                  <code>{file}</code>
                </li>
              ))}
            </ul>
          )}

          {scopeCheck.outOfScope.length > 0 ? (
            <div className="out-of-scope">
              <h4 className="scope-box-title scope-box-title-bad">
                Fora do escopo <span className="count-pill count-pill-bad">{scopeCheck.outOfScope.length}</span>
              </h4>
              <ul className="file-list file-list-bad">
                {scopeCheck.outOfScope.map((file) => (
                  <li key={file}>
                    <code>{file}</code>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      )}
    </SubSection>
  );
}
