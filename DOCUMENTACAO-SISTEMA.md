# Gestão Portas — Documentação do Sistema

| Item | Valor |
|------|-------|
| Versão do sistema | 1.3.0 — Pagamentos e recebimentos mistos |
| Última atualização | 23/11/2026 — planos com entrada, várias formas, parcelas, baixas combinadas e estorno auditável |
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
| 1.3.0 | 23/11/2026 | Pagar e receber passaram a aceitar várias condições (percentual ou valor), formas e parcelas; baixas podem combinar meios e ser estornadas sem apagar o histórico. |
| 1.2.0 | 23/11/2026 | Adicionada data de referência no Fluxo de Caixa e totais realizados acumulados até a data-limite nos Relatórios. |
| 1.1.0 | 23/11/2026 | Adicionado importador transacional e idempotente para migrar extratos, títulos, baixas, clientes e propostas comerciais a partir de manifesto privado validado. |
| 1.0.1 | 23/11/2026 | A exclusão de uma proposta passou a remover, na mesma transação, OF, venda e título a receber gerados pela aprovação. Exclusões com recebimento registrado são bloqueadas. |
| 1.0.0 | — | Base inicial do Gestão Portas. |

## 3. Mapa de telas / conexões

| Origem | Ação | Registros/telas conectados |
|--------|------|----------------------------|
| Gestão | Aprovar proposta | Gera OF em Produção/Expedição, venda e título em Contas a Receber; os resumos aparecem no Dashboard. |
| Propostas | Excluir proposta | Remove a proposta e os registros derivados ainda sem movimento financeiro; todas as telas conectadas são revalidadas. |
| Migração histórica | Executar manifesto validado | Cadastra extratos, títulos/baixas, clientes e propostas em uma transação; propostas assinadas também geram venda, OF e parcelas a receber. |

O inventário completo está em [`docs/README.md`](docs/README.md).

## 4. Papéis e acesso

A exclusão é executada no servidor e exige acesso ao módulo **Orçamentos**. As demais permissões estão descritas em [`docs/usuarios.md`](docs/usuarios.md) e [`docs/auth.md`](docs/auth.md).

## 5. Índice de rotas e onde olhar no código

| Tela/fluxo | Rota | Código principal |
|------------|------|------------------|
| Lista e exclusão de propostas | `/propostas` | `web/src/app/(app)/propostas/page.tsx` |
| Exclusão transacional | servidor | `web/src/models/services/excluirPropostaCompleta.ts` |
| Produção | `/producao` | `web/src/app/(app)/producao/page.tsx` |
| Expedição | `/expedicao` | `web/src/app/(app)/expedicao/page.tsx` |
| Vendas | `/vendas` | `web/src/app/(app)/vendas/page.tsx` |
| Contas a receber | `/financeiro/receber` | `web/src/app/(app)/financeiro/receber/page.tsx` |
| Fluxo de caixa por data | `/financeiro/fluxo` | `web/src/app/(app)/financeiro/fluxo/page.tsx` |
| Relatórios mensais e acumulados | `/financeiro/relatorios` | `web/src/app/(app)/financeiro/relatorios/page.tsx` |
| Dashboard | `/dashboard` | `web/src/models/services/dashboardMetrics.ts` |
| Importação histórica | comando administrativo | `web/scripts/importar-migracao.ts` |

## 6. Telas e fluxos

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

1. No Fluxo de Caixa, escolher a **Data de referência** e alternar entre **Dia**, **Semana** e **Mês**; a data permanece selecionada e define o período consultado.
2. O botão **Hoje** retorna a consulta à data atual.
3. Em Relatórios, escolher a **Data-limite**. O resumo mensal considera o mês completo dessa data.
4. O bloco acumulado soma entradas e saídas realizadas desde o início dos registros até o fim da data-limite.
5. **Mês anterior** e **Próximo mês** preservam o dia quando ele existe; caso contrário, usam o último dia válido do mês.

## 7. Regras de negócio

- A aprovação de uma proposta pode gerar OF, venda e título a receber.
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
- O saldo acumulado dos Relatórios é entradas realizadas menos saídas realizadas; não inclui o saldo inicial das contas.

## 8. Como usar o sistema (guia do dia a dia)

Para apagar uma proposta sem movimentação financeira: entre em **Propostas**, localize o registro, clique em **Excluir** e confirme. Se ela já tiver sido aprovada, a OF, a venda e o título ainda sem baixa também desaparecem das respectivas telas.

Se aparecer o aviso de recebimento registrado, entre em **Financeiro → Contas a Receber**, trate ou estorne a baixa conforme a rotina financeira e só então repita a exclusão.

Para revisar a carga histórica, use **Propostas** para os contratos, **Produção** para a OF, **Financeiro → A receber** para parcelas e **Financeiro → Conciliação** para os movimentos bancários. Itens classificados como **A revisar** exigem confirmação documental antes de mudar de categoria.

Para consultar outra data, entre em **Financeiro → Fluxo de caixa**, escolha a **Data de referência** e depois selecione **Dia**, **Semana** ou **Mês**. Em **Financeiro → Relatórios**, escolha a **Data-limite** para comparar o resumo do mês com as entradas, saídas e saldo acumulados até aquele dia. Use **Hoje** para voltar à data atual.

## 9. Checklist de validação

- Excluir proposta rascunho remove somente a proposta.
- Excluir proposta aprovada sem baixa remove proposta, OF, venda e título.
- O registro deixa de aparecer em Produção, Expedição, Vendas, Financeiro e Dashboard.
- Proposta com título baixado permanece intacta e mostra mensagem de bloqueio.
- Usuário sem acesso a Orçamentos não consegue excluir.
- Simulação da migração informa quantidades e totais sem persistir dados.
- A carga é atômica e a segunda simulação reconhece todos os registros existentes.
- Transferências internas aparecem somente no extrato; propostas sem assinatura não geram venda, OF ou conta a receber.
- A data escolhida permanece ao alternar Dia/Semana/Mês no Fluxo de Caixa.
- Semanas começam na segunda-feira e terminam no domingo; fevereiro e fins de mês usam datas válidas.
- Relatórios preservam os totais do mês completo e encerram o acumulado no fim da data-limite.
- Títulos pendentes não entram nos indicadores acumulados realizados.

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
