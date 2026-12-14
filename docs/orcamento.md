# Orçamento (Propostas)

## Descrição do módulo
Módulo comercial central do SystemOrc. Cria, edita, calcula, exporta e acompanha propostas de porta completa, revendedor, materiais e serviços.

## Objetivo de negócio
Transformar medidas/itens em valorFinal confiável, PDF para cliente e trilha até produção/venda.

## Usuários que utilizam
- **Vendedor:** cria e envia propostas
- **Gestor:** revisa margem e aprova
- **Admin:** configura margens/impostos que afetam o cálculo

## Fluxo completo (passo a passo)

### Porta / Revendedor
1. Ir em Propostas → **Nova proposta**
2. Escolher tipo (Peça completa, Revendedor, Materiais ou Serviços)
3. Selecionar **cliente cadastrado** (ou quick-create)
4. Opcional: upload **logo do cliente**
5. Preencher **Medidas**. Em **Custos extras**, revisar **Custo fixo** e **Frete**. Em propostas novas ou em andamento, o custo fixo acompanha o padrão atual até ser alterado manualmente; informar **Instalação** quando houver (começa em R$ 0).
6. Preencher **Acabamento** (galvanizada/pintura, soleira, fita PVC…)
7. Em **Apuração**, sistema calcula automaticamente (motor local)
8. Revisar BOM + valorFinal no **resumo lateral**
9. **Salvar** (rascunho) · **Marcar enviado** · **Copiar link** · **Gerar PDF** · **Exportar Excel**
10. Abrir **Proposta comercial** para ajustar itens, custos internos, logo, cor e condições. Em Materiais/Serviços, salvar itens e desconto atualiza o valor da proposta; em Porta/Revendedor, o PDF não altera a apuração.
10. Cliente abre `/o/{token}` no celular, vê o orçamento e pode **Aprovar**
11. Em Gestão: **Aprovar** (gera OF/venda) ou **Recusar** — aprovação pelo link do cliente só muda status, sem OF

### Revisar uma apuração de porta

1. Abra **Orçamentos → Apuração**. Para um cálculo anterior, clique em **Recalcular**. Propostas aprovadas, recusadas ou expiradas preservam seu cálculo.
2. Se a proposta já foi enviada, confirme o recálculo. O valor do link compartilhado pode mudar. Revise a **Proposta comercial**, atualize os itens do documento já salvo quando necessário e reenvie a proposta.
3. Se aparecer um aviso de custo pendente, clique em **Informar custos**, preencha o custo pela unidade exibida e use **Salvar custo e recalcular**. Essa ação requer acesso a **Configurações** e grava o custo no catálogo para os próximos orçamentos. Se você não tiver acesso, solicite o cadastro e depois clique em **Recalcular**.

### Composição dos valores e retirada de extras

- Em **Medidas**, informe a quantidade de portas idênticas e os custos extras do pedido inteiro. Confira na **Apuração** os motores em unidades, os materiais lineares em metros e o metalão de recuo 40×30 chapa 18 em barras de 6 m.
- Em **Configurações → Materiais e Valores → Motores**, marque **Central 220 V inclusa no kit** quando o kit já incluir a central. A Apuração informa a inclusão e a central avulsa sai da composição.
- Em **Proposta comercial**, a sugestão usa a quantidade da Apuração e fecha o subtotal até o centavo. Se a quantidade de Medidas divergir da última Apuração, recalcule antes de gerar a sugestão. Documentos salvos podem ser atualizados com **Trazer da apuração**, com gravação somente ao salvar.

- O card **Composição dos valores** mostra a regra usada na apuração salva. Na regra atual, custo de fabricação = materiais + custo fixo + frete. A instalação é somada para chegar à venda. Comissão e imposto são calculados sobre a venda.
- Linhas do BOM com custo zero recebem um aviso. Confira se o valor zero é esperado ou se falta informar o custo em **Configurações → Materiais e Valores**.
- Para retirar um extra opcional, use **Retirar** na linha do BOM. O servidor grava a opção de Acabamento e o recálculo na mesma transação. Se o cálculo falhar ou houver custos pendentes, a seleção não é alterada.
- Motor, lâmina, guias, eixo e tubo não podem ser retirados por essa ação. Para incluir novamente um extra, clique em **Editar extras**, mude a opção em **Acabamento** e clique em **Ver apuração**.
- Em proposta enviada, confirme antes de retirar e recalcular, pois o link compartilhado pode mudar. Propostas aprovadas, recusadas ou expiradas não permitem a retirada.
- Em Porta/Revendedor, remover uma linha em **Proposta comercial → Itens e valores** altera apenas o PDF comercial, sem alterar apuração ou valor de aprovação/produção. Em Materiais/Serviços, salvar as linhas atualiza o valor comercial da proposta.

### Materiais / Serviços
1. Nova proposta tipo Materiais ou Serviços
2. Selecionar cliente
3. Adicionar linhas na **tabela dinâmica** (item, qtd, preço, desconto); em Materiais/Serviços, vincular ao catálogo ou informar o custo interno por unidade
4. Totais recalculam (imposto venda 8% ou serviço 6%)
5. Salvar / Copiar link / PDF / Excel

## Link público do cliente

### Domínio (`.env`)
```env
NEXT_PUBLIC_APP_URL=http://localhost:3000
```
Em produção: `https://seu-dominio.com` (sem barra no final). O helper `src/lib/appUrl.ts` monta a URL absoluta.

### Como gerar
1. Na **Apuração** → **Copiar link**, ou na **Ficha** → **Copiar link do cliente** / **WhatsApp**
2. `POST /api/propostas/[id]/compartilhar` cria `shareToken`, define `enviadoEm` / `validoAte` (`agora + validadePropostaDias` da Configuração) e status `enviado`
3. Retorna URL: `{NEXT_PUBLIC_APP_URL}/o/{token}`

### Página pública
| Rota | Função |
|---|---|
| `/o/[token]` | Página do cliente (sem login) |
| `GET /api/o/[token]` | Dados públicos; `410` se expirado |
| `POST /api/o/[token]/aprovar` | Cliente aprova → status `aprovada` (sem gerar OF) |

O link permanece válido enquanto `now <= validoAte`. Depois disso a página mostra **expirado** e bloqueia aprovação.

## Telas necessárias
| Rota | Função |
|---|---|
| `/propostas` | Kanban padrão por status, opção Lista, filtros e Nova proposta |
| `/propostas/nova` | Tipo + cliente + logo |
| `/propostas/[id]/medidas` | Dados da porta |
| `/propostas/[id]/acabamento` | Acabamento |
| `/propostas/[id]/apuracao` | Cálculo, BOM, ações finais |
| `/propostas/[id]/documento` | Editor da proposta comercial (itens, prévia, PDF, situação, duplicar) |
| `/propostas/[id]/ficha` | Visualização/impressão + link público |
| `/o/[token]` | Orçamento público do cliente |

## Componentes de cada tela
- **Listagem:** PageHeader, filtros, indicadores, Kanban por status e opção DataTable
- **Nova:** FormSection, Command/Combobox cliente, Upload, Radio tipo
- **Wizard:** WizardSteps, Form fields, MoneySummary sticky, ActionBar
- **Itens:** tabela editável (Select item, Input qtd/preço/desconto)
- **Apuração:** Card totais, Table BOM, Botões Salvar/Cancelar/PDF/Excel/Enviar/Copiar link

## Estados
- **Loading:** skeleton listagem; spinner calcular/salvar
- **Vazio:** “Nenhuma proposta” + CTA Nova
- **Erro:** toast se calc falhar ou validação (lâmina/eixo obrigatórios)
- **Sucesso:** toast + atualização valorFinal

## Ações possíveis
Criar · Editar · Visualizar · Excluir · Calcular · Salvar · Cancelar · Gerar PDF · Exportar Excel · Enviar · Copiar link · Aprovar (cliente pelo link) · Aprovar (gestão + OF) · Recusar

## Proposta comercial (PDF)

O orçamento da Denara continua em `Proposta.dados`, `calcSnapshot` e `valorFinal`. O PDF do cliente é outro documento, gravado nos campos `tituloDocumento`, `escopo`, `corTema`, `desconto*` e na tabela `PropostaItem`.

- Ao abrir o editor sem nada salvo, os itens são sugeridos: a porta vira uma linha no `valorFinal` (medidas, acabamento, motor e composição no detalhe/escopo, sem custo nem comissão). Materiais/serviços usam as linhas do orçamento e, se faltar, uma linha de impostos para fechar o total da apuração.
- Salvar, desconto e textos **não** alteram `valorFinal`. Aprovação com ordem de produção segue na Apuração e em Gestão.
- Na **Apuração → Resumo comercial**, escolha e salve o desconto e confira o **Lucro estimado** ou **Prejuízo estimado**. Em Materiais/Serviços, preencha **Custo unitário interno** ou vincule um material do catálogo em cada linha e salve a proposta comercial. Custos ausentes são listados como pendências; os custos internos não aparecem no PDF. Para a regra e o guia, veja a [documentação oficial](../DOCUMENTACAO-SISTEMA.md#desconto-da-proposta-comercial).
- Em **Itens e valores**, o editor mostra o desconto aplicado e dá acesso à **Apuração** para alterá-lo.
- Situações do documento: `rascunho` / `pronta` → `enviado` → `aprovada` | `recusada` | `expirada`. Aprovada, recusada e expirada não editam; dá para reabrir como enviada ou duplicar.
- Prévia: `POST /api/propostas/documento/previa` (marca “PRÉVIA”). PDF oficial: `GET /api/propostas/[id]/pdf`.
- Logo da proposta (PNG/JPG) em `logoDocumentoUrl`; se vazio, usa a logo cadastrada em **Configurações → Empresa**.
- O link público e todas as páginas do PDF exibem “Gerado por GP Portas” discretamente no rodapé.
- Duplicar copia orçamento, apuração e documento como novo rascunho.

## Status
`rascunho` → `pronta` (após calcular) → `enviado` → `aprovada` | `recusada` | `expirada`

## Regras de negócio
- Para orçamentos só de materiais, `preco = custo / (1 - margem/100)` (cliente ou parceiro).
- Lucro estimado de Materiais/Serviços = total comercial após desconto − custo total dos itens − imposto calculado pela alíquota do tipo − comissão sobre a base antes do imposto. Cada linha precisa de custo interno ou vínculo a Material com custo positivo.
- Largura efetiva = vão + matriz(instalação × guia)
- Motor/eixo por faixas; offset eixo −4; trava a cada 7 lâminas
- Cadeia de portas: materiais + custo fixo + frete → custo de fabricação → venda (+ instalação) → valor final (+ comissão e imposto).
- Comissão vendedor 5% (config)
- Imposto venda 8% · serviço 6%
- Aprovar (gestão) gera OF + Venda + conta a receber
- Aprovar (link público) só altera status para `aprovada`
- Logo empresa (config) + logo cliente (proposta) no PDF
- A marca da empresa é principal; GP Portas aparece somente como assinatura pequena de geração.
- Validade do link = `EmpresaConfig.validadePropostaDias` a partir do compartilhamento
- Migração de contrato legado preserva cliente, materiais, valor, condições, prazo e referência. Documento sem assinatura visível entra como `enviado`; documento assinado pode entrar como `aprovada`, gerando venda, OF e parcelas pendentes, sem registrar pagamento sem evidência.

## Layout da tela de criação/edição (obrigatório)
```
[Header: Proposta #N · Cliente · Status]
[Steps: Cliente | Medidas | Acabamento | Apuração]

Main (form seções)          | Side sticky
- seções do formulário      | Resumo financeiro
- tabela itens (se aplicável)| Subtotal / Imposto / Total
                            | Motor / Área

[ActionBar: Cancelar | Salvar | Gerar PDF | Copiar link]
```
