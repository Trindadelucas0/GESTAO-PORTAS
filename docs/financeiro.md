# Financeiro

## Descrição
Núcleo de contas a receber/pagar, contas de caixa, fluxo de caixa, relatórios mensais e lançamento rápido.

## Objetivo
Caixa do dia, obrigações, saldos por conta e planejamento por período.

## Usuários
Financeiro, gestor.

## Telas
- `/financeiro/receber` — títulos a receber (cliente, categoria, baixa parcial)
- `/financeiro/pagar` — títulos a pagar (fornecedor, parcelas, categoria, baixa parcial)
- `/financeiro/contas` — contas caixa/banco/cartão + categorias
- `/financeiro/fluxo` — fluxo de caixa por data de referência (dia/semana/mês) + projeção
- `/financeiro/relatorios` — resumo mensal por categoria + realizado acumulado até a data-limite
- `/financeiro/conciliacao` · `/financeiro/metas` — extras existentes
- Dashboard — saldo atual, a pagar hoje, a receber hoje, botões **+ Entrada** / **+ Saída**

## Modelos
- `ContaFinanceira` — título (`receber`|`pagar`), valor, valorPago, vencimento, pagoEm, categoria, cliente, fornecedor, parcelas
- `BaixaFinanceira` — parte de uma baixa parcial/total; agrupa operação mista e registra autor e estorno
- `CategoriaFinanceira` — catálogo (entrada/saída/ambos)
- `ContaCaixa` — caixa | banco | cartão + saldoInicial

## Status de título
- Banco: `pendente` | `pago`
- UI: pendente · parcial · atrasado · pago/recebido (atrasado = vencido e não pago)

## Regras
- Compra gera pagar (parcelável)
- Aprovação de proposta / venda gera receber (categoria Vendas + cliente quando houver)
- Baixa parcial: soma em `valorPago`; quita quando `valorPago >= valor`
- Plano misto: condições por percentual/valor, forma, parcelas e primeiro vencimento devem fechar o total
- Baixa mista: até 10 partes, com forma e conta próprias, sem ultrapassar o saldo aberto
- Estorno exige motivo, preserva a auditoria e retira a operação dos cálculos realizados
- Saldo da conta caixa = saldoInicial + baixas receber − baixas pagar
- Fluxo: saldo inicial do período + entradas − saídas; projeção = títulos pendentes com vencimento no período
- Relatório mensal: soma de **baixas** no mês (não só títulos)
- A data de referência do Fluxo define o dia, a semana de segunda a domingo ou o mês completo exibido.
- O acumulado dos Relatórios soma somente baixas realizadas desde o início dos registros até o fim da data-limite; não inclui títulos pendentes nem saldo inicial das contas.
- Os KPIs mensais dos Relatórios continuam representando o mês completo que contém a data-limite.
- Excluir uma proposta aprovada remove o título gerado por ela somente quando ainda não existe baixa nem valor recebido. Com movimento financeiro, é obrigatório estornar a baixa antes.
- Migração histórica: cada movimento bancário fica pendente em Conciliação. Movimentos liquidados também geram título pago e baixa na data original; transferências entre contas próprias ficam somente no extrato.
- Classificações provisórias usam a categoria **A revisar** até existir comprovante para a reclassificação.

## Formas de pagamento
Dinheiro, Pix, Cartão, Boleto (`FORMAS_PAGAMENTO` em `lib/financeiro.ts`)

## Critérios de aceite
1. AP com fornecedor, categoria, N parcelas; baixa parcial e total
2. AR com cliente, categoria; baixa parcial; status UI coerente
3. Contas caixa/banco/cartão com saldo após baixas
4. Fluxo com data de referência preservada ao alternar Dia/Semana/Mês, incluindo realizado + projeção
5. Relatório: entradas, saídas, saldo e breakdown por categoria do mês completo
6. Relatório acumulado: entradas, saídas e saldo realizados até a data-limite
7. Lançamento rápido ≤5s (+ Entrada / + Saída)
8. Dashboard: saldo atual, a pagar hoje, a receber hoje
9. AP e AR aceitam entrada + saldo, várias formas e parcelamento independente por condição
10. Aprovação, compra e venda vinculam títulos ao registro de origem em transação única
11. Histórico mostra baixas ativas e estornadas; estorno recalcula caixa, título, fluxo e relatório
