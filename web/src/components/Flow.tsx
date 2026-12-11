const STEPS = [
  {
    title: 'TBD aberto',
    desc: 'A spec ainda tem decisão pendente.',
  },
  {
    title: 'Spec congelada',
    desc: 'Versão, contrato e escopo fixados; ninguém muda no meio.',
  },
  {
    title: 'Agente entrega',
    desc: 'Código em um branch, sem acesso à spec além do que foi congelado.',
  },
  {
    title: 'Gate',
    desc: 'Três conferências, na ordem:',
    checks: ['escopo', 'contrato', 'critérios'],
  },
  {
    title: 'Evidência',
    desc: 'JSON com veredito, achados e os passos HTTP de cada critério.',
  },
];

export function Flow() {
  return (
    <section className="section" id="fluxo" aria-labelledby="fluxo-title">
      <div className="section-head">
        <h2 className="section-title" id="fluxo-title">
          Fluxo
        </h2>
        <p className="section-lead">
          Da spec em rascunho ao veredito. O gate é a única etapa que decide se a entrega segue.
        </p>
      </div>

      <ol className="flow">
        {STEPS.map((step, index) => (
          <li key={step.title} className={`flow-step${step.checks ? ' flow-step-gate' : ''}`}>
            <div className="flow-node">
              <span className="flow-n" aria-hidden="true">
                {index + 1}
              </span>
              <p className="flow-title">{step.title}</p>
              <p className="flow-desc">{step.desc}</p>
              {step.checks ? (
                <ul className="flow-checks">
                  {step.checks.map((check) => (
                    <li key={check}>{check}</li>
                  ))}
                </ul>
              ) : null}
            </div>
          </li>
        ))}
      </ol>

      <p className="flow-caption">
        Com TBD aberto, o gate para no primeiro nó: bloqueia em 18 ms, sem subir a aplicação e sem
        chamar o agente. Com a spec congelada, ele roda os nove critérios de aceite contra a
        entrega e grava a evidência.
      </p>
    </section>
  );
}
