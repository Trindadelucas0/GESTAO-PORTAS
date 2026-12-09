# Financeiro

## Descrição
Núcleo de contas a receber/pagar, contas de caixa, fluxo de caixa, relatórios mensais, metas de vendas e lançamento rápido.

## Objetivo
Caixa do dia, obrigações, saldos por conta e planejamento por período.

## Usuários
Financeiro, gestor.

## Telas
- `/financeiro/receber` — títulos a receber (cliente, categoria, baixa parcial)
- `/financeiro/recibos` — histórico e filtros dos recibos emitidos a partir das baixas de A receber
- `/financeiro/pagar` — títulos a pagar (fornecedor, parcelas, categoria, baixa parcial)
- `/financeiro/contas` — contas caixa/banco/cartão + plano de contas explicado e editável
- `/financeiro/fluxo` — período adaptável (dia/semana/mês), realizado, projeção e evolução do saldo
- `/financeiro/relatorios` — DRE mensal por valores realizados, corte acumulado separado, gráficos e conferência dos movimentos
- `/financeiro/conciliacao` — lançamento e vínculo manual de movimentos bancários
- `/financeiro/metas` — dashboard de metas de vendas com situação, planejado × realizado, ritmo, projeção e evolução acumulada
- Dashboard — saldo atual, a pagar hoje, a receber hoje, botões **+ Entrada** / **+ Saída**

## Modelos
- `ContaFinanceira` — título (`receber`|`pagar`), valor, valorPago, vencimento, pagoEm, categoria, cliente, fornecedor, parcelas
- `BaixaFinanceira` — parte de uma baixa parcial/total; agrupa operação mista e registra autor e estorno
- `Recibo` — rascunho ou documento final de uma operação de recebimento, com número e dados congelados
- `CategoriaFinanceira` — plano de contas (entrada/saída/ambos), explicação de uso, grupo na DRE, situação e impacto no resultado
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
- No histórico de A receber, **Gerar / ver recibo** abre o editor com dados da baixa, cliente, venda e empresa. Uma operação mista gera um único recibo; finalizar atribui número. Estorno cancela o documento vinculado sem apagar o número ou gerar nova movimentação.
- Saldo da conta caixa = saldoInicial + baixas receber − baixas pagar
- Fluxo: saldo inicial do período + entradas − saídas; projeção = títulos pendentes com vencimento no período
- Relatório mensal: soma de **baixas** no mês (não só títulos)
- A data de referência do Fluxo define o dia, a semana de segunda a domingo ou o mês completo exibido.
- O acumulado dos Relatórios soma somente baixas realizadas desde o início dos registros até o fim da data-limite; não inclui títulos pendentes nem saldo inicial das contas.
- Os KPIs mensais dos Relatórios continuam representando o mês completo que contém a data-limite.
- O mês do relatório e a data final do acumulado são controles separados; links antigos com `data` continuam aceitos.
- A DRE usa as baixas realizadas e não estornadas do mês: Receita Bruta − Deduções − CMV − Despesas Operacionais + Outras Receitas Operacionais − IR/CSLL.
- Movimentações marcadas como Fora da DRE permanecem no fluxo financeiro sem alterar lucro ou prejuízo.
- Movimento sem grupo aparece como A classificar, gera aviso de DRE incompleta e não entra no resultado até revisão.
- A exportação mensal gera as abas DRE e Movimentos.
- O plano inicial possui 45 contas e pode receber contas personalizadas. Contas inativas permanecem no histórico e deixam de aparecer em novos lançamentos.
- Transferência entre contas próprias não impacta resultado e não pode ser usada como receita ou despesa comum.
- A seleção de plano de contas é validada no servidor conforme entrada ou saída.
- Títulos e nomes extensos aparecem resumidos em uma linha nas listagens; o conteúdo completo fica disponível ao passar o mouse, sem aumentar a altura da linha.
- Metas de vendas consideram o último dia completo do intervalo e são classificadas como agendadas, em andamento, atingidas ou encerradas sem atingir.
- O realizado vem das vendas registradas no período. Metas sobrepostas continuam independentes e podem considerar a mesma venda.
- Ritmo necessário = valor restante ÷ dias restantes; a projeção final usa a média diária já realizada.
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
12. Relatórios separa mês analisado de acumulado até e não mistura realizado com pendente
13. A pagar e A receber filtram e resumem os valores por plano de contas
14. Toda conta padrão explica quando usar; transferência interna não altera o resultado
15. DRE apresenta grupos, subtotais e resultado líquido por valores realizados
16. Conta sem grupo sinaliza relatório incompleto; Fora da DRE não altera o resultado
17. Excel da DRE contém estrutura resumida e movimentos para conferência
18. Metas mostra indicadores, pizza por situação, barras de planejado × realizado e evolução da meta escolhida
19. Dashboard de Metas mantém criação/exclusão, estados de erro/vazio e leitura em cartões no celular
