import type { ReactNode } from 'react';
import type { CheckStatus, Verdict } from './types';
import { statusLabel, statusMark, statusTone, verdictLabel } from './format';

/** Marca isolada (✓, ✗, •) com nome acessível para o leitor de tela. */
export function Mark({ status }: { status: CheckStatus }) {
  return (
    <span className={`mark mark-${statusTone[status]}`} role="img" aria-label={statusLabel[status]}>
      {statusMark[status]}
    </span>
  );
}

/** Selo de status de um critério, regra ou checagem. */
export function StatusChip({ status, code = false }: { status: CheckStatus; code?: boolean }) {
  return (
    <span className={`chip chip-${statusTone[status]}`}>
      <Mark status={status} />
      {statusLabel[status]}
      {code ? <code className="chip-code">{status}</code> : null}
    </span>
  );
}

/** Veredito da execução: o sinal mais forte da página, por isso o selo é cheio. */
export function VerdictBadge({ verdict }: { verdict: Verdict }) {
  return (
    <span className={`verdict verdict-${statusTone[verdict]}`}>
      <span className="verdict-word">{verdictLabel[verdict]}</span>
      <code className="verdict-code">{verdict}</code>
    </span>
  );
}

export function Section({
  id,
  title,
  lead,
  children,
}: {
  id: string;
  title: string;
  lead?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="section" id={id} aria-labelledby={`${id}-title`}>
      <div className="section-head">
        <h2 className="section-title" id={`${id}-title`}>
          {title}
        </h2>
        {lead ? <p className="section-lead">{lead}</p> : null}
      </div>
      {children}
    </section>
  );
}

export function SubSection({
  id,
  title,
  count,
  children,
}: {
  id: string;
  title: string;
  count?: string;
  children: ReactNode;
}) {
  return (
    <section className="subsection" id={id} aria-labelledby={`${id}-title`}>
      <h3 className="subsection-title" id={`${id}-title`}>
        {title}
        {count ? <span className="subsection-count">{count}</span> : null}
      </h3>
      {children}
    </section>
  );
}

/** Bloco monoespaçado para evidência e JSON. */
export function Code({ children, block = false }: { children: ReactNode; block?: boolean }) {
  if (block) return <pre className="code code-block">{children}</pre>;
  return <code className="code">{children}</code>;
}

export function EmptyNote({ children }: { children: ReactNode }) {
  return <p className="empty-note">{children}</p>;
}
