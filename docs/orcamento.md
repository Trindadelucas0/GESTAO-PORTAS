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
2. Escolher tipo (Peça completa ou Revendedor)
3. Selecionar **cliente cadastrado** (ou quick-create)
4. Opcional: upload **logo do cliente**
5. Preencher **Medidas** (vão, instalação, guia, lâmina, motor, eixo, frete, solda…)
6. Preencher **Acabamento** (galvanizada/pintura, soleira, fita PVC…)
7. Em **Apuração**, sistema calcula automaticamente (motor local)
8. Revisar BOM + valorFinal no **resumo lateral**
9. **Salvar** (rascunho) · **Marcar enviado** · **Copiar link** · **Gerar PDF** · **Exportar Excel**
10. Cliente abre `/o/{token}` no celular, vê o orçamento e pode **Aprovar**
11. Em Gestão: **Aprovar** (gera OF/venda) ou **Recusar** — aprovação pelo link do cliente só muda status, sem OF

### Materiais / Serviços
1. Nova proposta tipo Materiais ou Serviços
2. Selecionar cliente
3. Adicionar linhas na **tabela dinâmica** (item do catálogo/estoque, qtd, preço, desconto)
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
| `/propostas` | Listagem + filtros + CTA Nova |
| `/propostas/nova` | Tipo + cliente + logo |
| `/propostas/[id]/medidas` | Dados da porta |
| `/propostas/[id]/acabamento` | Acabamento |
| `/propostas/[id]/apuracao` | Cálculo, BOM, ações finais |
| `/propostas/[id]/ficha` | Visualização/impressão + link público |
| `/o/[token]` | Orçamento público do cliente |

## Componentes de cada tela
- **Listagem:** PageHeader, FilterBar, DataTable, StatusBadge, Button primary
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

## Status
`rascunho` → `enviado` → `aprovada` | `recusada`

## Regras de negócio
- `preco = custo / (1 - margem/100)` (cliente 25% ou parceiro 25%)
- Largura efetiva = vão + matriz(instalação × guia)
- Motor/eixo por faixas; offset eixo −4; trava a cada 7 lâminas
- Cadeia: BOM → fabricação → venda (+inst/frete) → imposto → valorFinal
- Comissão vendedor 5% (config)
- Imposto venda 8% · serviço 6%
- Aprovar (gestão) gera OF + Venda + conta a receber
- Aprovar (link público) só altera status para `aprovada`
- Logo empresa (config) + logo cliente (proposta) no PDF
- Validade do link = `EmpresaConfig.validadePropostaDias` a partir do compartilhamento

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
