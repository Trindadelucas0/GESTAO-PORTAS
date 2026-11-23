# Migração LH Portas - checklist operacional

Fonte de acompanhamento da carga de extratos e contratos legados. Dados financeiros e pessoais não devem ser commitados; o manifesto usado na carga fica em diretório temporário e é removido após a validação.

## Fontes e comparação

- [x] Revisar as 234 linhas do extrato do Nubank e Itaú.
- [x] Revisar visualmente as seis páginas dos três contratos.
- [x] Comparar nomes, valores totais e parcelas de 50% com o extrato.
- [x] Registrar que o extrato termina em 20/10/2026 e os contratos são de novembro/2026.
- [x] Confirmar que nenhum recebimento dos contratos foi localizado.

## Preparação

- [x] Confirmar repositório, processo PM2 e PostgreSQL corretos na VPS.
- [x] Conferir registros existentes para não duplicar clientes, propostas, vendas ou ordens.
- [x] Criar importador com simulação, transação e identificação idempotente.
- [x] Gerar manifesto privado com as movimentações e propostas.
- [x] Executar typecheck e testes locais.
- [x] Executar simulação contra o banco de produção.

## Produção

- [x] Criar backup do PostgreSQL antes da carga.
- [x] Publicar o importador pelo repositório oficial e atualizar a cópia da VPS.
- [x] Executar a carga uma única vez.
- [x] Reexecutar em simulação para provar idempotência.

## Conferência

- [x] Conferir 234 extratos e três transferências internas sem título.
- [x] Conferir 231 títulos/baixas provenientes do extrato.
- [x] Conferir três clientes e três propostas comerciais.
- [x] Conferir OR.0091 como aprovada, com venda, ordem e duas parcelas pendentes.
- [x] Conferir OR.0092 e OR.0093 como enviadas, sem venda, ordem ou recebimento.
- [x] Conferir totais, datas, categoria `A revisar` e duplicidade legítima do DAS.
- [x] Conferir telas de Propostas e Dashboard; conferir Produção e Financeiro pelos mesmos indicadores e pelo banco.
- [x] Atualizar documentação e registrar resultado da execução.
