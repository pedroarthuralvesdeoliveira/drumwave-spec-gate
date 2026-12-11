import { REPO_URL } from '../data/runs';

const COMMANDS = ['npm ci', 'npx prisma migrate deploy', 'npm run gate:all'];

export function Footer() {
  return (
    <footer className="footer">
      <div className="footer-grid">
        <section className="footer-block" aria-labelledby="rodar-title">
          <h2 className="footer-title" id="rodar-title">
            Como rodar
          </h2>
          <p className="footer-text">
            Na raiz do repositório, com o banco do <code>docker compose</code> de pé:
          </p>
          <pre className="code code-block footer-code">
            {COMMANDS.join('\n')}
          </pre>
          <p className="footer-text">
            O último comando roda os três cenários, grava as evidências em <code>evidence/</code> e
            copia os três JSON para este painel.
          </p>
        </section>

        <section className="footer-block" aria-labelledby="real-title">
          <h2 className="footer-title" id="real-title">
            O que é real e o que é simulado
          </h2>
          <ul className="footer-list">
            <li>
              <strong>Real:</strong> as três evidências. Cada uma foi gerada pelo gate, que subiu a
              aplicação de verdade, executou os passos HTTP e gravou o resultado.
            </li>
            <li>
              <strong>Simulado:</strong> as duas entregas. A alinhada e a desviada são código escrito
              para esta POC, com desvios plantados à mão. Não são saída de uma chamada ao Claude.
            </li>
            <li>
              <strong>Sem agente:</strong> o primeiro cenário. O gate confere só a spec e bloqueia
              antes de subir a aplicação.
            </li>
          </ul>
          <p className="footer-text">
            Este painel não faz nenhuma chamada de rede: os três JSON estão embutidos no build.
          </p>
        </section>
      </div>

      <p className="footer-repo">
        Repositório:{' '}
        <a href={REPO_URL} target="_blank" rel="noreferrer">
          {REPO_URL}
        </a>
      </p>
    </footer>
  );
}
