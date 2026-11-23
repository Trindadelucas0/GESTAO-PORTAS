# Produção (OF)

## Descrição
Kanban de ordens de fabricação.

## Objetivo
Controlar status da produção.

## Usuários
Produção, gestor.

## Fluxo
Aguardando → Em fabricação → Aguardando entrega → Entregue

## Telas
- /producao

## Componentes
Kanban cards, Badge, Button avanço

## Estados
Empty · Loading

## Ações
Avançar status · Abrir proposta

## Regras
Status persistido · Baixa estoque ao fabricar quando BOM existir

Uma OF gerada pela aprovação acompanha o ciclo de vida da proposta de origem. Ao excluir a proposta, a OF também é removida na mesma transação, desde que o título financeiro relacionado não possua baixa.
