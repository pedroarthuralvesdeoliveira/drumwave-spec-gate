import type { HttpStep } from '../types';
import { EmptyNote } from '../ui';

function json(value: unknown): string {
  return JSON.stringify(value, null, 2);
}

export function HttpSteps({ steps }: { steps: HttpStep[] }) {
  if (steps.length === 0) {
    return <EmptyNote>Nenhum passo HTTP: o critério não foi executado.</EmptyNote>;
  }

  return (
    <div className="steps">
      <p className="steps-head">
        <span className="steps-title">
          Passos HTTP <span className="steps-count">{steps.length}</span>
        </span>
        <span className="steps-hint">Abra um passo para ver a requisição e a resposta em JSON.</span>
      </p>
      <ol className="step-list">
        {steps.map((step, index) => (
          <li key={`${step.label}-${index}`}>
            <details className="step">
              <summary className="step-summary">
                <span className="step-n" aria-hidden="true">
                  {index + 1}
                </span>
                <span className="step-label">{step.label}</span>
                <span className="step-line">
                  <code className="step-method">{step.request.method}</code>
                  <code className="step-path">{step.request.path}</code>
                  <span className="step-arrow" aria-hidden="true">
                    →
                  </span>
                  <code className="step-status">{step.response.status}</code>
                </span>
              </summary>
              <div className="step-body">
                <div className="step-pane">
                  <p className="pane-title">Requisição</p>
                  <pre className="code code-block">{json(step.request)}</pre>
                </div>
                <div className="step-pane">
                  <p className="pane-title">
                    Resposta <span className="pane-status">{step.response.status}</span>
                  </p>
                  <pre className="code code-block">{json(step.response)}</pre>
                </div>
              </div>
            </details>
          </li>
        ))}
      </ol>
    </div>
  );
}
