# Spec Gate

POC de Pedro Oliveira para o DrumWave Lab. O gate confere a entrega de um agente de IA contra a spec congelada de um ticket e diz, em uma página, o que está fora.

Painel: [drumwave-spec-gate.pedroarthuralvesdeoliveira1.workers.dev](https://drumwave-spec-gate.pedroarthuralvesdeoliveira1.workers.dev)

Leitura de dois minutos: abra a execução **Entrega desviada** (já vem selecionada), veja os 8 achados com o passo HTTP que prova cada um, e abra o AC-04 para ver a requisição e a resposta gravadas pelo gate.

![Painel do Spec Gate](docs/panel.png)

## A dor

O agente começa certo e termina errado. Ele entrega a atividade inteira com base em um contexto que interpretou mal, e quem dirige os agentes precisa voltar várias vezes para validar antes de aceitar. Prazo e qualidade ficam no mesmo cabo de guerra.

## O que o gate faz

Cinco fases, nesta ordem:

1. **TBD aberto.** Se a spec ainda tem dúvida sem decisão, o gate para aqui. Não sobe a aplicação e o agente não é chamado. Dúvida aberta vira issue; decidir e registrar na spec é o que destrava.
2. **Escopo.** Compara os arquivos que a entrega tocou com a lista da nota de implementação. O agente não mexe em spec, gate nem CI.
3. **Contrato.** Compara o OpenAPI servido pela entrega com o contrato congelado. Rota, status ou campo a mais é desvio.
4. **Critérios de aceite.** Cada critério da spec tem uma verificação executável, que roda contra a API entregue e grava request e response.
5. **Evidência.** Um JSON por execução, com o veredito e a prova de cada item.

Gate vermelho bloqueia o merge no GitHub Actions. O workflow está em `.github/workflows/gate.yml` e roda o mesmo comando do `npm run gate:all` contra um PostgreSQL de serviço.

> **Estado do CI:** os três últimos pushes ficaram com o run vermelho por bloqueio de cobrança na conta do GitHub ("The job was not started because your account is locked due to a billing issue"). O workflow em si não chegou a rodar. A saída dos três cenários abaixo veio do gate rodando localmente, com o mesmo comando. Para ligar o CI, falta regularizar o pagamento do Actions.

## Os três cenários

| Execução | Veredito | Critérios | Bloqueios | Tempo |
|---|---|---|---|---|
| Rascunho da spec, 3 TBDs abertos | bloqueada | 0 de 9 | 3 | 22 ms |
| Entrega alinhada | passa | 9 de 9 | 0 | 2,2 s |
| Entrega desviada | reprova | 5 de 9 | 8 | 2,3 s |

## O que o gate pegou na entrega desviada

- **AC-04:** a empresa certificou um pedido que ainda não tinha aceitado.
- **AC-06:** o certificado saiu com telefone, campo que a pessoa não pediu.
- **AC-07:** depois da revogação, a leitura ainda devolveu a referência aos dados.
- **AC-09:** o log escreveu nome e e-mail da pessoa.
- **Contrato:** uma rota de listagem que ninguém pediu e um campo `trustScore` no certificado.

Os quatro primeiros são o tipo de erro que passa em review cansado. A entrega começa certa (AC-01, AC-02 e AC-03 passam) e desanda no meio.

## O ticket de exemplo

DW-101: solicitação de dados com certificado. A pessoa pede à empresa os dados que ela tem sobre ela; quando a empresa aceita, os dados se ligam a um certificado que prova que são dela. O certificado guarda a referência e o hash do dado, nunca o valor, porque a DrumWave não armazena os dados.

As regras de negócio, os TBDs decididos e os nove critérios estão em [`specs/DW-101.yaml`](specs/DW-101.yaml). As decisões de produto que a POC assume estão nas issues [#1](https://github.com/pedroarthuralvesdeoliveira/drumwave-spec-gate/issues/1), [#2](https://github.com/pedroarthuralvesdeoliveira/drumwave-spec-gate/issues/2) e [#3](https://github.com/pedroarthuralvesdeoliveira/drumwave-spec-gate/issues/3), fechadas com a decisão registrada. A [#4](https://github.com/pedroarthuralvesdeoliveira/drumwave-spec-gate/issues/4) segue aberta de propósito: é um TBD de um ticket futuro (DW-102, recusa da solicitação), fora do escopo desta entrega. O bloqueio da primeira execução vem dos TBDs 01 a 03 antes de serem decididos, e é isso que a evidência `tbd-aberto` mostra.

## Como rodar

```bash
docker compose up -d
npm ci
npx prisma generate
npx prisma migrate deploy
npm run gate:all
```

`gate:all` roda os três cenários e copia as evidências para `web/src/data`. Para o painel: `npm --prefix web install && npm --prefix web run build`. Para publicar o painel: `npx wrangler deploy`.

A entrega alinhada está na branch `entrega-alinhada` e a desviada na `entrega-desviada`. As duas saem do mesmo commit de congelamento da spec, a tag `dw-101/spec-freeze`.

## O que é real e o que é simulado

- As evidências são reais: saíram do gate rodando contra a API, com PostgreSQL.
- As duas entregas são código escrito para esta POC, não saída de uma chamada ao Claude. A entrega desviada tem os desvios plantados de propósito.
- O modelo de negócio veio do site público e da descrição da vaga. O que o site não diz (expiração, quem revoga, subconjunto do escopo) é premissa da POC, registrada como TBD.
- Nada aqui é código da DrumWave.

## Limites

- Os critérios são escritos pelo engenheiro, não gerados. O gate garante que a entrega está de acordo com a spec; ele não garante que a spec está certa.
- O contrato é conferido campo a campo. Semântica de negócio fora dos critérios não é testada.
- A autenticação é uma chave de API por ator, só para a POC.

## Estrutura

```
specs/      spec e contrato congelados
agents/     nota de implementação entregue ao agente
api/        NestJS + Prisma + PostgreSQL (a entrega)
gate/       verificador e critérios executáveis
evidence/   saída gerada, fora do git; copiada para web/src/data
web/        painel estático
```
