# Gestão Portas — Documentação do Sistema

| Item | Valor |
|------|-------|
| Versão do sistema | 1.9.0 — Kanban de propostas |
| Última atualização | 14/12/2026 — Kanban de propostas por status |
| Fonte oficial | Este arquivo; detalhes das telas permanecem vinculados em `docs/` |

## 1. Como usar este documento

Esta é a fonte única das regras de comportamento do sistema. As fichas detalhadas dos módulos ficam em `docs/` e são referenciadas aqui sem criar uma segunda regra conflitante.

## 2. Tecnologias utilizadas

- Interface e servidor: Next.js 15 e React 19.
- Persistência: PostgreSQL com Prisma.
- Componentes visuais: Ant Design.

### 2.1 Histórico de versões

| Versão | Data | Mudança |
|--------|------|---------|
| 1.9.0 | 14/12/2026 | Propostas abre em Kanban por status, com alternativa Lista e mudança de situação pelos cartões. A aprovação no quadro usa a confirmação de Gestão. |
| 1.8.0 | 09/12/2026 | Financeiro ganhou recibos vinculados às baixas de A receber, com editor organizado, prévia visual e PDF, histórico e cancelamento por estorno. |
| 1.7.9 | 09/12/2026 | O produto e a empresa passam a se chamar GP Portas. O sistema pode ser instalado no celular e abre em tela cheia. |
| 1.7.10 | 09/12/2026 | Medidas passa a permitir selecionar **A decidir** no lado do motor, além de Direito e Esquerdo. |
| 1.7.8 | 08/12/2026 | Lucro/prejuízo estimado para Porta, Revendedor, Materiais e Serviços; custo interno por item e vínculo ao catálogo. |
| 1.7.7 | 07/12/2026 | Desconto, total do PDF e lucro estimado reunidos no Resumo comercial da Apuração. |
| 1.7.6 | 07/12/2026 | O editor comercial mostra o lucro ou prejuízo estimado das propostas de porta após o desconto. |
| 1.7.5 | 07/12/2026 | A Apuração ganhou o botão Aplicar desconto, que abre o editor diretamente no campo. |
| 1.7.4 | 07/12/2026 | Medidas passa a carregar o custo fixo atual nas propostas novas e em andamento, preservando ajustes manuais e o histórico de propostas finalizadas. |
| 1.7.3 | 07/12/2026 | O desconto da proposta comercial identifica percentual ou valor em reais, limita o valor ao subtotal e limpa o número ao trocar o tipo. |
| 1.7.2 | 02/12/2026 | Apuração totaliza materiais por porta e custos extras por pedido. Inclui metalão por barra, central inclusa no kit e subtotal sugerido pela apuração. |
| 1.7.1 | 02/12/2026 | Fabricação soma materiais, custo fixo e frete. Instalação permanece separada e começa em zero. |
| 1.7.0 | 26/11/2026 | Apuração detalha a composição dos valores, alerta componentes sem custo e permite retirar extras opcionais com recálculo atômico. |
| 1.6.3 | 26/11/2026 | Apuração de portas seleciona motor pela área e altura, inclui o custo do eixo e informa custos de catálogo pendentes. |
| 1.6.2 | 24/11/2026 | A logo enviada em Configurações → Empresa é salva imediatamente e aplicada em todas as superfícies; foi removido o fallback fixo da LH. |
| 1.6.1 | 24/11/2026 | Login e áreas externas mantêm Gestão Portas; a área autenticada usa a empresa configurada; links e PDFs identificam discretamente o produto. |
| 1.6.0 | 24/11/2026 | Metas de vendas ganhou dashboard com indicadores, gráficos de situação e comparação, evolução acumulada, ritmo necessário e projeção final. |
| 1.5.1 | 24/11/2026 | Aplicada a identidade visual da LH Portas Automáticas no login, navegação e cantos inferiores das telas autenticadas. |
| 1.5.0 | 24/11/2026 | Relatórios recebeu DRE gerencial por regime de caixa, classificação do plano de contas, alertas de pendência e Excel com DRE e movimentos. |
| 1.4.1 | 24/11/2026 | A pagar e A receber passaram a limitar títulos e nomes longos a uma linha, com consulta do texto completo por tooltip e largura correta da tabela. |
| 1.4.0 | 24/11/2026 | Relatórios, Fluxo, A pagar e A receber receberam leitura em formato de dashboard; mês e corte foram separados; o plano de contas passou a ter explicações, filtros e 45 contas iniciais. |
| 1.3.0 | 23/11/2026 | Pagar e receber passaram a aceitar várias condições (percentual ou valor), formas e parcelas; baixas podem combinar meios e ser estornadas sem apagar o histórico. |
| 1.2.0 | 23/11/2026 | Adicionada data de referência no Fluxo de Caixa e totais realizados acumulados até a data-limite nos Relatórios. |
| 1.1.0 | 23/11/2026 | Adicionado importador transacional e idempotente para migrar extratos, títulos, baixas, clientes e propostas comerciais a partir de manifesto privado validado. |
| 1.0.1 | 23/11/2026 | A exclusão de uma proposta passou a remover, na mesma transação, OF, venda e título a receber gerados pela aprovação. Exclusões com recebimento registrado são bloqueadas. |
| 1.0.0 | — | Base inicial do Gestão Portas. |

## 3. Mapa de telas / conexões

| Origem | Ação | Registros/telas conectados |
|--------|------|----------------------------|
| Gestão | Aprovar proposta | Gera OF em Produção/Expedição, venda e título em Contas a Receber; os resumos aparecem no Dashboard. |
| A receber | Gerar / ver recibo no histórico de baixas | Abre o editor para a operação recebida; a emissão não gera nova entrada no caixa. |
| A receber | Estornar operação | Cancela o recibo vinculado e preserva o número e o histórico. |
| Propostas | Excluir proposta | Remove a proposta e os registros derivados ainda sem movimento financeiro; todas as telas conectadas são revalidadas. |
| Migração histórica | Executar manifesto validado | Cadastra extratos, títulos/baixas, clientes e propostas em uma transação; propostas assinadas também geram venda, OF e parcelas a receber. |

O inventário completo está em [`docs/README.md`](docs/README.md).

## 4. Papéis e acesso

A exclusão é executada no servidor e exige acesso ao módulo **Orçamentos**. As demais permissões estão descritas em [`docs/usuarios.md`](docs/usuarios.md) e [`docs/auth.md`](docs/auth.md).

## 5. Índice de rotas e onde olhar no código

| Tela/fluxo | Rota | Código principal |
|------------|------|------------------|
| Login e identidade visual | `/entrar` e telas autenticadas | `web/src/app/entrar/page.tsx`, `web/src/components/Brand.tsx`, `web/src/components/AppShell.tsx` |
| Kanban, lista e exclusão de propostas | `/propostas` | `web/src/app/(app)/propostas/page.tsx`, `web/src/components/modules/propostas/PropostasKanban.tsx` |
| Proposta comercial e desconto do PDF | `/propostas/[id]/documento` | `web/src/components/propostas/documento/EditorDocumento.tsx`, `web/src/models/services/documento/schema.ts` |
| Resumo comercial e custos por item | `/propostas/[id]/apuracao`, catálogo `GET /api/propostas/catalogo-custos` | `web/src/components/propostas/documento/ResumoComercialApuracao.tsx`, `web/src/models/services/documento/lucro.ts` |
| Apuração de portas | `/propostas/[id]/apuracao` | `web/src/app/(app)/propostas/[id]/apuracao/page.tsx`, `web/src/app/api/propostas/[id]/calcular/route.ts`, `web/src/models/calc/calcEngine.ts` |
| Serviços padrão | `/configuracoes/calculo` | `web/src/app/(app)/configuracoes/calculo/page.tsx` |
| Exclusão transacional | servidor | `web/src/models/services/excluirPropostaCompleta.ts` |
| Produção | `/producao` | `web/src/app/(app)/producao/page.tsx` |
| Expedição | `/expedicao` | `web/src/app/(app)/expedicao/page.tsx` |
| Vendas | `/vendas` | `web/src/app/(app)/vendas/page.tsx` |
| Contas a receber | `/financeiro/receber` | `web/src/app/(app)/financeiro/receber/page.tsx` |
| Recibos | `/financeiro/recibos` e `/financeiro/recibos/[operacaoId]` | `web/src/components/modules/financeiro/EditorRecibo.tsx`, `web/src/models/services/recibos.ts`, `web/src/models/services/pdf/recibo.tsx` |
| Fluxo de caixa por data | `/financeiro/fluxo` | `web/src/app/(app)/financeiro/fluxo/page.tsx` |
| DRE e relatórios financeiros | `/financeiro/relatorios` | `web/src/app/(app)/financeiro/relatorios/page.tsx`, `web/src/lib/dre.ts` |
| Classificação do plano de contas | `/financeiro/contas` | `web/src/components/modules/financeiro/ContasClient.tsx` |
| Dashboard de metas de vendas | `/financeiro/metas` | `web/src/components/modules/financeiro/MetasDashboard.tsx`, `web/src/models/services/metasDashboard.ts` |
| Dashboard | `/dashboard` | `web/src/models/services/dashboardMetrics.ts` |
| Importação histórica | comando administrativo | `web/scripts/importar-migracao.ts` |

## 6. Telas e fluxos

### Kanban de propostas

Em **Propostas**, a visualização padrão é **Kanban**. As colunas mostram Rascunho, Pronta, Enviado, Aprovada, Recusada e Expirada, com a quantidade de propostas em cada uma. Busca, filtros, indicadores e criação permanecem na tela. **Lista** recupera a tabela e suas ações. O botão de visualização conserva a escolha na URL durante a navegação e ao aplicar filtros.

Cada cartão mostra número, cliente, tipo e valor e abre a Apuração ou a Proposta comercial. Para mudar a situação, arraste o cartão no computador ou use **Mover para** no celular ou com teclado. Apenas destinos permitidos pelo fluxo do documento são oferecidos. Mover um rascunho para **Pronta** abre a Apuração; a situação só muda após o cálculo. **Aprovada** abre a confirmação de Gestão, incluindo plano de pagamento, criação de venda e conta a receber e OF opcional. Propostas já aprovadas não podem ser movidas rapidamente pelo quadro por poderem ter registros derivados.

### Apuração de portas

A área do vão e o limite de altura determinam o motor. Em **Medidas**, o campo **Lado do motor** permite **Direito**, **Esquerdo** ou **A decidir**; esta última opção registra que a definição ficará para depois, sem mudar a composição do cálculo. A composição usa o custo por metro de **Eixo de aço** em **Configurações → Materiais e Valores** e o comprimento calculado do eixo. **Serviços padrão** define **Custo fixo** e **Frete**, usados para preencher novas propostas. Em **Medidas**, ambos são editáveis e aceitam zero. **Instalação** é preenchida na proposta e começa em R$ 0 para propostas novas.

Quando um componente utilizado está sem custo válido, a Apuração mostra os itens pendentes e preserva o último total gravado. Quem tem acesso a **Configurações** pode informar o valor no próprio orçamento. O servidor grava o custo no catálogo junto com o novo cálculo. Veja [Regras de cálculo](docs/regras-calculo.md) e [Orçamentos](docs/orcamento.md).

**Medidas → Qtd. de portas** dimensiona os materiais da proposta. A escolha do motor e do eixo usa as dimensões de cada porta. Custo fixo, frete e instalação são valores do pedido inteiro. Em propostas novas ou em andamento, **Custo fixo** acompanha o valor atual de Serviços padrão enquanto não houver ajuste manual na proposta; valores digitados manualmente e propostas aprovadas ou recusadas preservam o valor gravado. O metalão de recuo 40×30 chapa 18 é comprado em barras de 6 m, sem emendas. A opção **Central 220 V inclusa no kit**, no cadastro do motor, impede a cobrança avulsa.

O card **Composição dos valores** mostra materiais, custo fixo, frete, custo de fabricação, instalação, venda, comissão, imposto e total. Apurações antigas mantêm os valores e a fórmula original até o recálculo permitido. A Solda salva nas configurações ou em Medidas é reaproveitada como Custo fixo quando ainda não há valor no campo novo. Itens do BOM com custo zero são destacados para conferência. Somente extras opcionais de **Acabamento** podem ser retirados da composição. A escolha e o novo cálculo são gravados juntos no servidor. Em propostas enviadas, o recálculo requer confirmação. Propostas finalizadas não permitem essa ação.

### Desconto da proposta comercial

Em **Apuração → Resumo comercial**, o usuário pode escolher **Percentual** ou **Valor fixo**. O campo mostra `%` ou `R$` conforme o tipo e aceita até 100% ou até o subtotal. Trocar ou remover o tipo limpa o número anterior. Para Porta e Revendedor, **Salvar desconto** grava o ajuste no documento comercial sem alterar a apuração usada na aprovação e na produção. Para Materiais e Serviços, salvar itens e desconto também atualiza o valor da proposta para o total comercial vigente.

No mesmo quadro, **Lucro estimado** mostra o total comercial após desconto menos os custos e encargos aplicáveis. Para Porta e Revendedor, usa materiais, custo fixo, frete, instalação, imposto e comissão da última apuração salva. Para Materiais e Serviços, soma os custos internos por item, o imposto configurado para o tipo e a comissão sobre a base comercial. Em cada item, selecione um material do catálogo ou informe **Custo unitário interno**. O custo de catálogo é copiado para a proposta ao salvar; mudanças no catálogo não atualizam propostas salvas automaticamente, mas um novo salvamento do item vinculado captura o custo atual. Se faltar custo, o resultado fica pendente e lista os itens a completar. Quando a diferença é negativa, aparece **Prejuízo estimado**. Os custos são internos e não aparecem no PDF do cliente.

### Dashboard de metas de vendas

1. **Financeiro → Metas** apresenta os totais planejado e realizado, quantidade de metas e quantas foram atingidas.
2. **Situação das metas** separa metas agendadas, em andamento, atingidas e encerradas sem atingir; **Meta × realizado** compara os valores de todos os períodos.
3. Em **Meta em análise**, o usuário escolhe uma meta e acompanha percentual, valor restante, dias restantes, ritmo diário necessário e projeção final.
4. **Evolução acumulada** compara as vendas registradas com o ritmo esperado. Períodos curtos usam pontos diários, períodos médios pontos semanais e períodos longos pontos mensais.
5. No celular, os gráficos ocupam uma coluna e a tabela vira uma lista de cartões com as informações e ações prioritárias.

### Identidade visual

1. A tela de login, o título do navegador e o aplicativo instalado apresentam o produto **GP Portas**.
2. Depois do login, nome e logo vêm de **Configurações → Empresa**. Nesta instalação o nome cadastrado é **GP Portas**.
3. As telas autenticadas aplicam a marca da empresa no menu e, no computador, nos dois cantos inferiores da área de conteúdo.
4. As marcas inferiores não recebem cliques. No celular elas ficam ocultas para não cobrir botões. Também não aparecem na impressão.
5. O link público e o PDF mantêm a logo da empresa emissora e exibem **Gerado por GP Portas** discretamente no rodapé.
6. Sem logo configurada ou quando a imagem não carrega, as superfícies mostram as iniciais do nome cadastrado. Com o nome GP Portas, as iniciais são **GP**.
7. No celular, o menu vira uma gaveta. O endereço pode ser instalado: no Chrome, **Adicionar à tela inicial** ou **Instalar aplicativo**; no Safari, **Compartilhar → Adicionar à Tela de Início**. O ícone abre o sistema em tela cheia. Sem internet, aparece um aviso para tentar de novo.

### Exclusão de proposta

1. O usuário confirma a exclusão na lista de Propostas.
2. O servidor confere a permissão e a existência da proposta.
3. Se o título relacionado possuir baixa ou valor recebido, a exclusão é recusada e nenhuma informação é removida.
4. Sem movimento financeiro, uma única transação remove OF, venda, título a receber e proposta.
5. Propostas, Gestão, Produção, Expedição, Vendas, Financeiro e Dashboard são atualizados.

### Migração de dados históricos

1. Preparar um manifesto JSON privado, fora do Git, seguindo a validação do importador.
2. Executar sem `--apply` para validar arquivo, referências, conta bancária e registros já existentes.
3. Criar e validar backup do PostgreSQL.
4. Executar com `--apply`; toda a carga ocorre em uma única transação.
5. Reexecutar sem `--apply`: os registros devem ser reconhecidos pelas chaves de migração e não duplicados.
6. Conferir as telas e reconciliar manualmente somente o que possuir evidência.

### Consulta financeira por data

1. No Fluxo de Caixa, escolher **Dia**, **Semana** ou **Mês**. O campo ao lado muda para **Dia escolhido**, **Semana que contém** ou **Mês analisado** e sempre mostra o intervalo resultante.
2. **Anterior**, **Hoje** e **Próximo** avançam conforme o período selecionado. Semanas continuam de segunda a domingo.
3. O painel principal explica o saldo previsto como saldo realizado + valores a receber − valores a pagar.
4. Em Relatórios, **Mês analisado** controla a DRE do mês completo; **Acumulado até** controla separadamente o saldo financeiro histórico.
5. A DRE mostra Receita Bruta, Deduções, Receita Líquida, CMV, Lucro Bruto, Despesas Operacionais, Resultado Operacional, IR/CSLL e Resultado Líquido.
6. Os gráficos e a conferência dos movimentos permanecem abaixo da DRE. Valores realizados e títulos ainda pendentes continuam separados.

## 7. Regras de negócio

- A aprovação de uma proposta pode gerar OF, venda e título a receber.
- Custo de fabricação = materiais + custo fixo + frete. Venda = custo de fabricação + instalação. Comissão e imposto são calculados sobre a venda. A margem continua nas regras de preço de materiais.
- Retirar extra opcional atualiza o acabamento, BOM e valores na mesma transação. Falha de cálculo não grava a nova seleção. Motor, lâmina, guias, eixo e tubo são itens protegidos.
- Retirar linha no editor da proposta comercial altera somente o PDF; não altera a apuração usada para aprovação e produção.
- O desconto percentual da proposta comercial não pode superar 100%; o desconto fixo não pode superar o subtotal dos itens.
- A exclusão de proposta aprovada deve tratar esses registros como um único conjunto.
- Uma falha em qualquer etapa cancela toda a exclusão.
- Título com baixa financeira não pode ser removido pela exclusão da proposta; a baixa deve ser estornada antes.
- A interface só confirma sucesso quando a transação realmente termina.
- Movimentos do extrato entram na Conciliação como pendentes. Transferências entre contas próprias não geram receita ou despesa.
- Movimentos históricos liquidados geram título pago e baixa na data original; a classificação e a referência de origem ficam preservadas.
- Contrato sem assinatura visível permanece como proposta enviada. Contrato assinado pode ser migrado como aprovado, com venda, OF e parcelas pendentes, mas só recebe baixa quando houver comprovante ou extrato compatível.
- Toda entidade migrada recebe uma chave estável. Reexecutar a mesma carga não cria duplicidades.
- O Fluxo de Caixa usa a data de referência para calcular o dia, a semana de segunda a domingo ou o mês completo.
- Os indicadores acumulados consideram somente baixas realizadas até a data-limite. Títulos pendentes permanecem exclusivos da projeção do Fluxo.
- O saldo acumulado dos Relatórios é entradas realizadas menos saídas realizadas; não inclui o saldo inicial das contas e permanece separado da DRE mensal.
- A DRE é gerencial por regime de caixa: considera somente baixas realizadas, não estornadas, no mês analisado.
- O resultado líquido segue: Receita Bruta − Deduções − CMV − Despesas Operacionais + Outras Receitas Operacionais − IR/CSLL.
- Empréstimos, aportes, distribuição de lucros, parcelas de empréstimos, faturas de cartão, aplicações e transferências próprias ficam **Fora da DRE** sem deixar de aparecer no fluxo financeiro.
- Contas sem grupo não alteram o lucro ou prejuízo até revisão; a tela avisa que a DRE está incompleta e informa o valor pendente.
- O plano de contas possui nome, movimento permitido, explicação **Quando usar** e **Grupo na DRE**. Contas personalizadas podem ser criadas, editadas ou inativadas.
- **Transferência entre contas próprias** aceita entrada e saída, mas não representa receita ou despesa e não entra no resultado financeiro.
- Lançamentos a receber só aceitam contas de entrada; lançamentos a pagar só aceitam contas de saída. A validação ocorre no servidor.
- A meta considera vendas cuja data de criação esteja entre o início e o fim informados, incluindo o último dia completo.
- Uma meta é **Agendada** antes do início, **Em andamento** durante o período, **Atingida** ao alcançar 100% e **Encerrada sem atingir** quando termina abaixo de 100%.
- Metas com períodos sobrepostos permanecem independentes; a mesma venda participa de cada meta cujo período contenha sua data.
- O ritmo necessário divide o valor restante pelos dias restantes. A projeção usa a média diária realizada no período e não é apresentada antes do início.

## 8. Como usar o sistema (guia do dia a dia)

Para acompanhar orçamentos, abra **Propostas**: o **Kanban** separa as propostas pelo status. Use **Mover para** no cartão ou arraste para uma coluna permitida. Confirme a mudança; ao aprovar, revise o plano de pagamento e escolha se deve abrir uma OF. Use **Lista** para acessar a tabela, inclusive Duplicar, PDF e Excluir. A busca e os filtros funcionam nas duas visualizações.

Em **Financeiro → A receber**, abra o **Histórico** de um título que teve recebimento e clique em **Gerar / ver recibo**. Confira os participantes e o pagamento na seção **Dados do recibo**; ajuste descrição, observações e cor. A **Prévia do recibo** mostra uma folha visual atualizada imediatamente; alterne para **PDF** para conferir o arquivo gerado. No celular, use as abas **Editor** e **Prévia**. Use **Salvar rascunho** ou **Finalizar recibo**. Após finalizar, baixe, imprima ou compartilhe o PDF. Em **Financeiro → Recibos**, busque por número/cliente e filtre por data e situação. Se o recebimento for estornado, o recibo fica cancelado e mantém seu número; uma nova baixa permite outro recibo. Recibos não registram recebimento nem alteram o caixa.

Em **Orçamentos → Medidas**, no campo **Lado do motor**, selecione **Direito**, **Esquerdo** ou **A decidir**. Use **A decidir** quando o lado ainda não estiver definido; depois, volte às medidas e troque pela opção correta antes da fabricação. Em **Orçamentos → Apuração**, clique em **Recalcular** para atualizar um orçamento antigo em aberto. Para propostas enviadas, confirme a atualização, revise a **Proposta comercial** e reenvie ao cliente. Se aparecer **Custos pendentes**, use **Informar custos → Salvar custo e recalcular** com permissão de Configurações.

Após alterar a quantidade em **Medidas**, recalcule na **Apuração**. Na **Proposta comercial**, a sugestão usa a quantidade e o total calculados. Se o documento já estiver salvo, use **Trazer da apuração** para atualizar a sugestão e revise os ajustes comerciais antes de salvar.

Para aplicar desconto no PDF, abra **Apuração → Resumo comercial**. Escolha **Percentual** ou **Valor fixo**, digite o número, confira o **Total do PDF** e clique em **Salvar desconto**. Ao trocar o tipo, informe novamente o desconto. Em Materiais e Serviços, salvar o desconto também atualiza o valor comercial usado para compartilhar ou aprovar a proposta.

Na mesma seção, confira o **Lucro estimado** antes de enviar. Para Materiais e Serviços, abra **Proposta comercial → Itens e valores**, selecione um material do catálogo ou informe **Custo unitário interno** em cada linha e salve. Volte à **Apuração → Resumo comercial** para conferir o resultado. Para Porta e Revendedor, se alterar medidas ou custos, recalcule a apuração antes de usar a estimativa. Os campos de custo são internos e não aparecem no PDF do cliente.

Quem tem acesso a **Configurações** pode editar **Custo fixo** e **Frete** em **Regras de cálculo → Serviços padrão → Salvar regras**. Ao abrir **Medidas → Custos extras** em uma proposta nova ou em andamento, confira o custo fixo trazido das configurações; se precisar de uma exceção para aquele pedido, digite outro valor e salve para preservá-lo como ajuste manual. Propostas aprovadas ou recusadas mantêm o valor histórico. Confira o resultado em **Apuração → Composição dos valores**. Para retirar um extra opcional, use **Retirar** na linha correspondente. Para restaurá-lo, clique em **Editar extras**, altere a opção em **Acabamento** e use **Ver apuração**. Em propostas enviadas, confirme o recálculo e revise a proposta comercial antes de reenviar. Retirar uma linha em **Proposta comercial** afeta somente o PDF.

Ao abrir o endereço do sistema, confirme a marca **GP Portas** acima do formulário de login. No celular, use o menu do navegador e escolha **Adicionar à tela inicial** para abrir como aplicativo. Depois de entrar, acesse **Configurações gerais → Empresa → Logo da empresa** e use **Enviar logo** ou **Trocar logo**. O envio salva a imagem imediatamente e atualiza o menu, os cantos inferiores no computador, a ficha, o orçamento público e os documentos. Nos orçamentos enviados, a empresa continua em destaque e **Gerado por GP Portas** aparece apenas como assinatura discreta. Uma logo própria da proposta continua tendo prioridade somente naquele documento.

Para apagar uma proposta sem movimentação financeira: entre em **Propostas**, localize o registro, clique em **Excluir** e confirme. Se ela já tiver sido aprovada, a OF, a venda e o título ainda sem baixa também desaparecem das respectivas telas.

Se aparecer o aviso de recebimento registrado, entre em **Financeiro → Contas a Receber**, trate ou estorne a baixa conforme a rotina financeira e só então repita a exclusão.

Para revisar a carga histórica, use **Propostas** para os contratos, **Produção** para a OF, **Financeiro → A receber** para parcelas e **Financeiro → Conciliação** para os movimentos bancários. Itens classificados como **A revisar** exigem confirmação documental antes de mudar de categoria.

Para consultar o caixa, entre em **Financeiro → Fluxo de caixa**, escolha **Dia**, **Semana** ou **Mês** e depois informe a data correspondente. A tela mostra primeiro o saldo previsto, depois o que já aconteceu e, separadamente, o que ainda vai vencer.

Em **Financeiro → Relatórios**, escolha o **Mês analisado** para montar a DRE por valores recebidos e pagos. Leia os subtotais até **Lucro ou prejuízo líquido do exercício**; **Acumulado até** permanece como visão separada do saldo financeiro histórico. Use os gráficos e a conferência abaixo da DRE para revisar cada valor.

Em **Financeiro → Metas**, clique em **Nova meta**, informe título, valor e intervalo. Use os gráficos superiores para comparar os períodos e escolha uma opção em **Meta em análise** para conferir ritmo, projeção e evolução. A exclusão remove somente o planejamento; as vendas permanecem intactas.

Se aparecer **DRE incompleta**, clique em **Classificar plano de contas**, edite as contas indicadas e escolha seu **Grupo na DRE**. Se a movimentação não representar receita ou despesa, escolha **Fora da DRE**. O resultado deixa de mostrar o alerta quando todos os movimentos do mês estão classificados.

Para baixar o relatório, clique em **Exportar DRE**. O arquivo contém a aba **DRE**, com grupos e subtotais, e a aba **Movimentos**, com os lançamentos que permitem conferir os valores.

Ao lançar uma conta a pagar ou receber, abra **Plano de contas** e leia a explicação abaixo da opção selecionada. Para manter o catálogo, entre em **Financeiro → Contas e plano de contas**. A inativação impede novos usos sem apagar o histórico; renomear altera o rótulo também nos relatórios antigos.

## 9. Checklist de validação

- Baixa simples, parcial ou com formas divididas gera somente um recibo por operação, com soma, data e formas consistentes com A receber.
- Prévia e PDF final usam o mesmo modelo; número é atribuído somente ao finalizar.
- Nova tentativa de emissão da mesma operação reabre o recibo; estorno cancela e impede compartilhar um documento válido.
- Usuários sem permissão Financeiro não acessam editor, API de prévia ou PDF.

- Login exibe a logo e o nome GP Portas sem distorção em desktop e celular.
- Telas autenticadas exibem nome e logo da empresa configurada. No computador, as duas marcas inferiores não bloqueiam conteúdo ou ações.
- No celular, o menu abre pela gaveta, as marcas inferiores ficam ocultas e o sistema pode ser instalado na tela inicial com o nome GP Portas.
- Link público e todas as páginas do PDF mostram “Gerado por GP Portas” em tamanho discreto, mantendo a marca da empresa como principal.
- Metas classifica corretamente períodos futuros, ativos, atingidos e encerrados sem atingir.
- Vendas do último dia entram no realizado; metas sobrepostas calculam seus resultados de forma independente.
- Pizza, barras e evolução apresentam estado vazio, carregamento e leitura adaptada ao celular.
- Excluir proposta rascunho remove somente a proposta.
- Excluir proposta aprovada sem baixa remove proposta, OF, venda e título.
- O registro deixa de aparecer em Produção, Expedição, Vendas, Financeiro e Dashboard.
- Proposta com título baixado permanece intacta e mostra mensagem de bloqueio.
- Apuração exibe a cadeia de valores e sinaliza itens do BOM com custo zero.
- Porta e Revendedor calculam lucro/prejuízo com os custos da última apuração válida, aplicando o desconto do PDF ao resultado.
- Materiais e Serviços calculam lucro/prejuízo com custo por linha, imposto e comissão; custo ausente aparece como pendência, nunca como zero presumido.
- O custo ligado ao catálogo é salvo como referência histórica da proposta e não aparece no PDF do cliente.
- Retirar cada extra opcional atualiza acabamento, BOM e valores; motor, lâmina, guias, eixo e tubo não podem ser retirados.
- Falha ou custo pendente não grava a seleção de retirada; proposta enviada exige confirmação e proposta finalizada bloqueia a ação.
- Editar itens do PDF comercial não altera o snapshot da porta nem o valor usado na aprovação de Porta/Revendedor; em Materiais/Serviços, salvar os itens atualiza o valor comercial da proposta.
- Usuário sem acesso a Orçamentos não consegue excluir.
- Simulação da migração informa quantidades e totais sem persistir dados.
- A carga é atômica e a segunda simulação reconhece todos os registros existentes.
- Transferências internas aparecem somente no extrato; propostas sem assinatura não geram venda, OF ou conta a receber.
- A data escolhida permanece ao alternar Dia/Semana/Mês no Fluxo de Caixa.
- Semanas começam na segunda-feira e terminam no domingo; fevereiro e fins de mês usam datas válidas.
- A DRE preserva o mês completo e o saldo financeiro acumulado encerra no fim da data-limite.
- Títulos pendentes não entram nos indicadores acumulados realizados.
- Dia, Semana e Mês exibem o intervalo correto e os botões Anterior/Próximo respeitam a opção selecionada.
- Relatórios permite escolher o mês completo e a data de corte acumulada em campos separados.
- O catálogo contém 45 contas iniciais com explicação de uso; contas personalizadas continuam permitidas.
- Transferências entre contas próprias não alteram entradas, saídas ou saldo de resultado.
- Pagar e Receber filtram por plano de contas e não aceitam uma conta de movimento incompatível.
- Receita Líquida, Lucro Bruto, Resultado Operacional e Resultado Líquido seguem as fórmulas documentadas.
- Valores Fora da DRE não alteram o resultado; valores sem grupo geram alerta de relatório incompleto.
- A exportação mensal contém abas DRE e Movimentos com totais coerentes com a tela.

## 10. Segurança

- A autorização é validada no servidor.
- As operações usam Prisma e uma transação de banco.
- Não há SQL montado com entrada do usuário.
- Erros internos não são enviados à interface.
- O manifesto contém dados financeiros e pessoais e não deve ser versionado. O importador valida tipos, limites básicos, identificadores únicos e referências antes de gravar.

## 11. Deploy / ambiente

Variáveis e preparação local estão descritas no [`README.md`](README.md). Segredos não pertencem a esta documentação.

O comando administrativo é `npm run migrar:dados -- --file <manifesto.json>` para simular e acrescenta `--apply` somente depois do backup. O arquivo de manifesto fica fora do repositório.

Cada `push` na branch `main` aciona `.github/workflows/deploy-vps.yml` em um runner exclusivo da VPS. O fluxo instala dependências, valida tipos e regras financeiras e chama o publicador protegido. Antes de cada publicação, o publicador gera e valida um backup PostgreSQL; depois sincroniza o commit, aplica migrations pendentes, executa o build, reinicia o PM2 e confirma `/api/health`.

## 12. Ao atualizar este documento

Atualize versão, data, histórico, mapa, regra afetada, guia e checklist na mesma entrega de qualquer mudança perceptível.

## 13. Planos de pagamento e recebimento mistos (versão 1.3.0)

### Funcionamento

1. Em **Gestão → Aprovar**, **Vendas → Nova venda**, **Compras → Nova compra** e nos novos títulos financeiros, o valor pode ser dividido em condições por percentual ou valor.
2. Cada condição possui forma própria — Dinheiro, Pix, Cartão ou Boleto —, quantidade de 1 a 60 parcelas e primeiro vencimento.
3. Exemplo válido: 30% em Dinheiro na entrada, 20% em Pix e 50% em três boletos. O exemplo gera cinco títulos e a soma em centavos fecha o valor original.
4. Aprovação, compra e venda gravam o documento de origem e todos os títulos em uma única transação. Se uma etapa falhar, nenhuma parte é mantida.
5. Na ação **Receber/Pagar**, **Adicionar forma** divide uma única baixa em até dez partes, cada uma com valor, forma e conta de caixa próprias.
6. **Histórico → Estornar operação** exige motivo, mantém o registro para auditoria e recalcula o valor pago, o caixa, o fluxo e os relatórios.
7. No **Lançamento rápido**, o link **Mais opções de pagamento** abre automaticamente o formulário completo de novo título com as condições divididas.

### Regras e proteções

- A soma do plano deve corresponder ao total; diferenças maiores que um centavo são recusadas.
- Nenhuma baixa pode superar o saldo em aberto, inclusive quando dividida entre formas.
- Contas de caixa inativas ou inexistentes não recebem baixa.
- Todas as partes da mesma baixa usam um identificador comum, para que o estorno reverta a operação completa.
- Baixas estornadas não entram em saldos, fluxo, exportação nem relatórios, mas continuam visíveis no histórico.
- Títulos vinculados a compra/venda ou com qualquer histórico de baixa não podem ser apagados isoladamente.

### Como conferir

- Criar um plano 30% + 20% + 50% parcelado e confirmar que os títulos somam exatamente o total.
- Registrar uma baixa em duas formas e confirmar as duas linhas no histórico e o saldo correto do título.
- Estornar a operação e confirmar que o título volta a ficar pendente, sem apagar o histórico.
- Verificar que o valor estornado deixou de aparecer no Fluxo de Caixa, Relatórios e exportação mensal.

## 14. Relatórios financeiros e plano de contas (versão 1.4.0)

- **Relatórios** usa um mês completo para o resultado e uma data independente para o acumulado.
- **Fluxo de caixa** apresenta saldo inicial, realizado, pendências e saldo previsto, com gráfico de evolução.
- **A pagar** e **A receber** exibem total em aberto, vencidos, gráfico, filtro e coluna de plano de contas.
- O plano inicial veio da aba `Plano de Contas` do extrato da LH Portas e pode ser complementado com contas personalizadas.
- A migração preserva vínculos existentes e padroniza Vendas, Marketing e Aluguel nos nomes canônicos sem apagar títulos ou baixas.

## 15. DRE gerencial (versão 1.5.0)

- A DRE mensal usa somente valores efetivamente recebidos e pagos, com baixas estornadas excluídas.
- O plano de contas define onde cada movimento aparece na DRE; o servidor valida a compatibilidade entre entrada/saída e o grupo escolhido.
- Contas padrão seguras foram classificadas automaticamente. Contas ambíguas e personalizadas permanecem **A classificar** para evitar um resultado artificial.
- O Excel replica a estrutura da tela e mantém os movimentos em uma aba separada para conferência.
