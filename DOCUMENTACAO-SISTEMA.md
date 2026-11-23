# Gestão Portas — Documentação do Sistema

| Item | Valor |
|------|-------|
| Versão do sistema | 1.1.0 — Migração histórica |
| Última atualização | 23/11/2026 — importação controlada de extratos e contratos legados |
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

## 8. Como usar o sistema (guia do dia a dia)

Para apagar uma proposta sem movimentação financeira: entre em **Propostas**, localize o registro, clique em **Excluir** e confirme. Se ela já tiver sido aprovada, a OF, a venda e o título ainda sem baixa também desaparecem das respectivas telas.

Se aparecer o aviso de recebimento registrado, entre em **Financeiro → Contas a Receber**, trate ou estorne a baixa conforme a rotina financeira e só então repita a exclusão.

Para revisar a carga histórica, use **Propostas** para os contratos, **Produção** para a OF, **Financeiro → A receber** para parcelas e **Financeiro → Conciliação** para os movimentos bancários. Itens classificados como **A revisar** exigem confirmação documental antes de mudar de categoria.

## 9. Checklist de validação

- Excluir proposta rascunho remove somente a proposta.
- Excluir proposta aprovada sem baixa remove proposta, OF, venda e título.
- O registro deixa de aparecer em Produção, Expedição, Vendas, Financeiro e Dashboard.
- Proposta com título baixado permanece intacta e mostra mensagem de bloqueio.
- Usuário sem acesso a Orçamentos não consegue excluir.
- Simulação da migração informa quantidades e totais sem persistir dados.
- A carga é atômica e a segunda simulação reconhece todos os registros existentes.
- Transferências internas aparecem somente no extrato; propostas sem assinatura não geram venda, OF ou conta a receber.

## 10. Segurança

- A autorização é validada no servidor.
- As operações usam Prisma e uma transação de banco.
- Não há SQL montado com entrada do usuário.
- Erros internos não são enviados à interface.
- O manifesto contém dados financeiros e pessoais e não deve ser versionado. O importador valida tipos, limites básicos, identificadores únicos e referências antes de gravar.

## 11. Deploy / ambiente

Variáveis e preparação local estão descritas no [`README.md`](README.md). Segredos não pertencem a esta documentação.

O comando administrativo é `npm run migrar:dados -- --file <manifesto.json>` para simular e acrescenta `--apply` somente depois do backup. O arquivo de manifesto fica fora do repositório.

## 12. Ao atualizar este documento

Atualize versão, data, histórico, mapa, regra afetada, guia e checklist na mesma entrega de qualquer mudança perceptível.
