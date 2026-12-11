export function Header() {
  return (
    <header className="masthead">
      <p className="eyebrow">Prova de conceito · leitura de evidência</p>
      <h1 className="masthead-title">Spec Gate · DW-101</h1>
      <p className="masthead-sub">
        Um gate que confere a entrega de um agente de IA contra uma spec congelada e só aprova com
        evidência que uma pessoa consegue ler. Ticket de exemplo: solicitação de dados com
        certificado.
      </p>

      <p className="masthead-note">
        As três execuções abaixo foram geradas pelo gate de verdade. As duas entregas foram escritas
        à mão para esta POC, com desvios plantados de propósito, e não são saída de uma chamada ao
        Claude.
      </p>
    </header>
  );
}
