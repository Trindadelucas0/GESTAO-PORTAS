# Gestão / Aprovar

## Descrição
Análise custo × venda × margem e aprovação de propostas.

## Objetivo
Liberar produção e venda só com margem ok.

## Usuários
Gestor.

## Fluxo
1. Lista propostas rascunho/enviadas
2. Visualiza margem
3. Aprova → OF + Venda + receber
4. Ou recusa → status recusado

## Telas
- /gestao

## Componentes
DataTable, StatusBadge, AlertDialog, Button

## Estados
Empty · Loading · Confirmação

## Ações
Aprovar · Recusar · Abrir proposta

## Regras
Aprovação chama aprovarProposta service
