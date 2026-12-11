import type { Evidence } from '../types';
import { formatDate, formatDuration, formatInstant, premiseParts, runKindLabel, statusTone } from '../format';
import { REPO_URL } from '../data/runs';
import { VerdictBadge } from '../ui';
import { Findings } from './Findings';
import { CriteriaTable } from './CriteriaTable';
import { ContractSection } from './ContractSection';
import { ScopeSection } from './ScopeSection';
import { RulesSection } from './RulesSection';
import { TbdsSection } from './TbdsSection';

interface RunDetailProps {
  run: Evidence;
  expanded: Record<string, boolean>;
  onToggleCriterion: (id: string) => void;
  onExpandAll: (open: boolean) => void;
}

export function RunDetail({
  run,
  expanded,
  onToggleCriterion,
  onExpandAll,
}: RunDetailProps) {
  const specStatus = run.spec.status === 'frozen' ? 'congelada' : 'rascunho';

  return (
    <section
      className={`section detail detail-${statusTone[run.verdict]}`}
      id="detalhe"
      aria-labelledby="detalhe-title"
    >
      <div className="detail-head">
        <p className="detail-eyebrow">Detalhe da execução selecionada</p>
        <h2 className="detail-title" id="detalhe-title">
          {run.run.label}
        </h2>
        <div className="detail-verdict">
          <VerdictBadge verdict={run.verdict} />
          <span className="detail-summary">
            {run.summary.passed}/{run.summary.criteria} critérios aprovados ·{' '}
            {run.summary.failed} reprovado{run.summary.failed === 1 ? '' : 's'} ·{' '}
            {run.summary.blocked} bloqueado{run.summary.blocked === 1 ? '' : 's'} ·{' '}
            {run.summary.findings} achado{run.summary.findings === 1 ? '' : 's'}
          </span>
        </div>
      </div>

      <dl className="meta-grid">
        <div>
          <dt>Tipo de execução</dt>
          <dd>{runKindLabel[run.run.kind]}</dd>
        </div>
        <div>
          <dt>Branch</dt>
          <dd>
            <code>{run.run.branch}</code>
          </dd>
        </div>
        <div>
          <dt>Ref</dt>
          <dd>
            <code>{run.run.ref}</code>
          </dd>
        </div>
        <div>
          <dt>Início</dt>
          <dd>{formatInstant(run.run.startedAt)}</dd>
        </div>
        <div>
          <dt>Duração</dt>
          <dd>{formatDuration(run.run.durationMs)}</dd>
        </div>
        <div>
          <dt>Spec</dt>
          <dd>
            <code>{run.spec.file}</code> · v{run.spec.version} · {specStatus}
            {run.spec.frozenAt ? ` em ${formatDate(run.spec.frozenAt)}` : ''}
          </dd>
        </div>
        <div>
          <dt>Aplicação</dt>
          <dd>
            {run.app.stack.join(' · ')}
            {run.app.postgres ? ` · PostgreSQL ${run.app.postgres}` : ' · banco não subido'}
          </dd>
        </div>
        <div>
          <dt>Node</dt>
          <dd>{run.app.node}</dd>
        </div>
      </dl>

      <details className="spec-context">
        <summary>O que a spec pede (problema, premissas, fora do escopo)</summary>
        <div className="spec-context-body">
          <div className="spec-context-block">
            <h4>Problema</h4>
            <p>{run.spec.problem.trim()}</p>
          </div>
          <div className="spec-context-block">
            <h4>Premissas</h4>
            <ul>
              {run.spec.premises.map((premise, index) => {
                const { claim, complement } = premiseParts(premise);
                return (
                  <li key={index}>
                    {claim}
                    {complement ? <span className="premise-complement"> — {complement}</span> : null}
                  </li>
                );
              })}
            </ul>
          </div>
          <div className="spec-context-block">
            <h4>Fora do escopo</h4>
            <ul>
              {run.spec.notInScope.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
          <p className="spec-context-foot">
            Ticket {run.ticket} · {run.title} · evidência{' '}
            <code>{run.schema}</code> · repositório{' '}
            <a href={REPO_URL} target="_blank" rel="noreferrer">
              {REPO_URL.replace('https://', '')}
            </a>
          </p>
        </div>
      </details>

      <Findings run={run} onOpenCriterion={onToggleCriterion} />

      <CriteriaTable
        run={run}
        expanded={expanded}
        onToggle={onToggleCriterion}
        onExpandAll={onExpandAll}
      />

      <ContractSection run={run} />
      <ScopeSection run={run} />
      <RulesSection run={run} />
      <TbdsSection run={run} />
    </section>
  );
}
