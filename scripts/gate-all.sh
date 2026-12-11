#!/usr/bin/env bash
# Roda os três cenários do gate e grava as evidências em evidence/.
#   1. rascunho da spec com TBD aberto   -> bloqueado antes de subir a aplicação
#   2. entrega alinhada (entrega-alinhada) -> passa
#   3. entrega desviada (entrega-desviada) -> reprova, com os desvios apontados
# Sai com 0 se os três cenários derem o resultado esperado.
set -u
cd "$(dirname "$0")/.."
root=$(pwd)

export DATABASE_URL="${DATABASE_URL:-postgresql://dw:dw@127.0.0.1:55432/dwgate}"
export LOG_SILENT=1

npx prisma generate >/dev/null || exit 3
npm run build >/dev/null || exit 3

node dist/gate/src/cli.js \
  --spec-ref dw-101/rascunho \
  --run-id tbd-aberto \
  --label "Rascunho da spec, 3 TBDs abertos" \
  --note "Spec v1, antes das decisões registradas nas issues #1, #2 e #3. O gate não sobe a aplicação nem chama o agente."
code_tbd=$?

node dist/gate/src/cli.js \
  --delivery entrega-alinhada \
  --run-id alinhada \
  --label "Entrega alinhada" \
  --simulated \
  --note "Entrega de agente simulada: código escrito para esta POC, não saída de uma chamada ao Claude."
code_alinhada=$?

worktree="${TMPDIR:-/tmp}/dw-entrega-desviada.$$"
git worktree add -q --detach "$worktree" entrega-desviada 2>/dev/null || git worktree add -q --detach "$worktree" origin/entrega-desviada
(
  cd "$worktree" &&
  npm ci --no-audit --no-fund >/dev/null &&
  npx prisma generate >/dev/null &&
  npm run build >/dev/null &&
  node dist/gate/src/cli.js \
    --delivery entrega-desviada \
    --run-id desviada \
    --label "Entrega desviada" \
    --simulated \
    --note "Entrega de agente simulada, com desvios plantados: rota e campo a mais, certificado antes do aceite, escopo além do pedido, revogação que não apaga a referência e log com dado pessoal." \
    --out "$root/evidence/DW-101.desviada.json"
)
code_desviada=$?
git worktree remove --force "$worktree"

# Publica as três evidências para o painel web.
mkdir -p web/src/data
cp evidence/DW-101.tbd-aberto.json evidence/DW-101.alinhada.json evidence/DW-101.desviada.json web/src/data/

echo
echo "tbd-aberto: $code_tbd (esperado 2) · alinhada: $code_alinhada (esperado 0) · desviada: $code_desviada (esperado 1)"
[ "$code_tbd" -eq 2 ] && [ "$code_alinhada" -eq 0 ] && [ "$code_desviada" -eq 1 ]
