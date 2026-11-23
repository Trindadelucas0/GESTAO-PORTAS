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
- `/financeiro/fluxo` — fluxo de caixa (dia/semana/mês) + projeção
- `/financeiro/relatorios` — resumo mensal por categoria
- `/financeiro/conciliacao` · `/financeiro/metas` — extras existentes
- Dashboard — saldo atual, a pagar hoje, a receber hoje, botões **+ Entrada** / **+ Saída**

## Modelos
- `ContaFinanceira` — título (`receber`|`pagar`), valor, valorPago, vencimento, pagoEm, categoria, cliente, fornecedor, parcelas
- `BaixaFinanceira` — baixa parcial/total com forma e conta caixa
- `CategoriaFinanceira` — catálogo (entrada/saída/ambos)
- `ContaCaixa` — caixa | banco | cartão + saldoInicial

## Status de título
- Banco: `pendente` | `pago`
- UI: pendente · parcial · atrasado · pago/recebido (atrasado = vencido e não pago)

## Regras
- Compra gera pagar (parcelável)
- Aprovação de proposta / venda gera receber (categoria Vendas + cliente quando houver)
- Baixa parcial: soma em `valorPago`; quita quando `valorPago >= valor`
- Saldo da conta caixa = saldoInicial + baixas receber − baixas pagar
- Fluxo: saldo inicial do período + entradas − saídas; projeção = títulos pendentes com vencimento no período
- Relatório mensal: soma de **baixas** no mês (não só títulos)
- Excluir uma proposta aprovada remove o título gerado por ela somente quando ainda não existe baixa nem valor recebido. Com movimento financeiro, é obrigatório estornar a baixa antes.
- Migração histórica: cada movimento bancário fica pendente em Conciliação. Movimentos liquidados também geram título pago e baixa na data original; transferências entre contas próprias ficam somente no extrato.
- Classificações provisórias usam a categoria **A revisar** até existir comprovante para a reclassificação.

## Formas de pagamento
Dinheiro, Pix, Cartão, Boleto (`FORMAS_PAGAMENTO` em `lib/financeiro.ts`)

## Critérios de aceite
1. AP com fornecedor, categoria, N parcelas; baixa parcial e total
2. AR com cliente, categoria; baixa parcial; status UI coerente
3. Contas caixa/banco/cartão com saldo após baixas
4. Fluxo mensal com realizado + projeção
5. Relatório: entradas, saídas, saldo, breakdown por categoria
6. Lançamento rápido ≤5s (+ Entrada / + Saída)
7. Dashboard: saldo atual, a pagar hoje, a receber hoje
