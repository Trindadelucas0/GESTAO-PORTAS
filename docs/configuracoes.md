# Configurações

## Descrição
Empresa, margens, impostos, prazos, materiais/motores, regras de cálculo.

## Objetivo
Calibrar preços e PDF antes de orçar.

## Usuários
Admin/gestor.

## Fluxo
Editar empresa → margens → impostos → salvar · Editar catálogo · Editar faixas cálculo

## Telas
/configuracoes · /materiais · /calculo

## Componentes
Tabs, Form, Table editável, Upload logo empresa

## Estados
Saving · Success · Error

## Ações
Salvar · Reset seed (opcional admin)

## Regras
O preço de materiais usa `preço = custo ÷ (1 − margem)`. O motor de portas usa as regras em `regraCalculo`.

Em **Configurações → Regras de cálculo → Serviços padrão**, preencha **Custo fixo R$** e **Frete R$** e clique em **Salvar regras**. O custo fixo atual preenche propostas novas e em andamento enquanto não houver um ajuste manual em **Medidas**; propostas aprovadas ou recusadas mantêm o valor histórico. A primeira leitura usa o valor antigo de **Solda** quando ainda não existe **Custo fixo**. A instalação começa em R$ 0 e é preenchida diretamente na proposta.

## Catálogo — /configuracoes/materiais (CRUD)
Abas **Materiais** e **Motores**, busca por nome/ID/categoria, criar, editar e excluir.

- Campos material: nome, ID técnico, categoria, unidade, custo.
- Campos motor: nome, ID técnico, tipo, capacidade (kg), custo.
- Só o **custo** é gravado. Cliente e parceiro são derivados das margens de /configuracoes
  (`EmpresaConfig.margemClientePct` / `margemParceiroPct`). No formulário dá para digitar o preço
  cliente ou parceiro que o custo é recalculado de volta (custo = preço × (1 − margem)).
- O **ID técnico** é a chave que o motor de cálculo procura (`calcEngine.findMat`, faixas de motor).
  Gerado pelo nome ao cadastrar, editável só na criação e bloqueado na edição.
  IDs usados pelo cálculo aparecem com o selo "cálculo" e avisam ao excluir —
  lista em `web/src/models/calc/catalogoIds.ts`.
- Implementação: `web/src/app/(app)/configuracoes/materiais/page.tsx` (server actions com sessão
  obrigatória) + `web/src/components/configuracoes/MateriaisClient.tsx`.
