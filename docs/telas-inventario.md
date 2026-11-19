# Inventário de telas (spec para build futuro)

Cada tela: objetivo, campos/selects, regras, aceite.  
**Não implementar agora** — apenas documentação.

---

## A. Auth e shell

### Login
- Campos: e-mail, senha  
- Aceite: sessão (`denara_auth` equivalente) + redirect dashboard  

### Shell / Dashboard
- Sidebar por permissão de abas  
- Cards resumo (qtd orçamentos, vendas, etc.)  

---

## B. Configurações (calibrar antes de orçar)

| Aba | Campos | Regra |
|---|---|---|
| Empresa | logo, nome, CNPJ, endereço, e-mail, tel, WhatsApp, cidade/UF, cores UI | cores não afetam PDF |
| Margens | cliente final **25%**, parceiro **25%** | só aqui; ocultas no orçamento |
| Custos | **só** comissão vendedor **5%** | instalação/frete/solda ficam no wizard porta |
| Imposto de Venda | **8%** | porta + materiais |
| Imposto de Serviço | **6%** | só orçamento de serviços |
| Prazos | entrega 20 dúteis; validade 30; condições; Pix/crédito/boleto; desconto à vista 5%; flag PDF itens off | defaults PDF/WhatsApp |

---

## C. Materiais e Valores + Config. Cálculo

### Materiais | Motores
- Colunas: nome, categoria, unidade, custo, preço cliente, preço parceiro  
- Aceite: custo 150 @25% → preço 200  
- Export PDF/CSV  

### Configuração de Cálculo
- Faixas motor/eixo; altura testeira; offset eixo (−4); trava a cada N; aba; tubo; matriz instalação×guia; frete  
- Aceite: cenário 3,50×2,80 coerente com calc API  

---

## D. Usuários e Perfis

- Usuário: nome, e-mail, senha, comissão, perfil, checkboxes de abas  
- Perfis seed: Produção, Financeiro, Vendedor  
- Abas permissionáveis: Dashboard, Orçamentos (todos os tipos), Gestão, OF, Vendas, Comissões, Financeiro, RH, Compras, Estoque, Expedição, Pintura, Config. Cálculo, Materiais e Valores, Configurações, Cadastros, Usuários, Trocar Senha  

---

## E. Orçamento Porta Completa (wizard)

Fonte prints: `captures/prints-wizard-porta/` + seed `captures/wizard-porta-seed.json`.

### 1. Cliente
Nome/Razão social* · Telefone/WhatsApp · Cidade · E-mail · Observações → **Próximo: Dados da porta**

### 2. Porta (caso validado nos prints: 3,50 × 2,80)

| Campo | Obrig. | Opções / valor print |
|---|---|---|
| Largura do vão (m) | * | **3,50** |
| Altura do vão (m) | * | **2,80** |
| Posição do eixo | | **Escondido (porta sobe)** · Aparente (porta diminui) |
| Tipo de instalação | | Mista · Entre paredes · **Atrás do vão** |
| Guia lateral | | 5 · 6 · **7** · 9 · 12 cm |
| Tubo de afastamento | | 40×40 · 40×60 · 40×80 (cadastro em Materiais) |
| Quantidade de portas | | **1** |
| Lado do motor | | **Direito** · Esquerdo (vista interna) |
| Tipo de lâmina principal | * | Lisa Ch.20/22/24 · Transvision Ch.20/22/24 · Porta mista |
| Instalação (R$) | | **1500** (editável no wizard) |
| Frete (R$) | | **350** |
| Solda (R$) | | **280** |
| Motor | opcional | catálogo (pode deixar vazio → recomenda por área) |
| Kit Testeira | * | Sem Testeira · 200kg—32cm … 1500kg—50cm |
| Eixo | * | 4,5"/114 · 5,5"/140 · 6,5"/165 · 8,5"/220 |
| Comprimento do eixo (m) | | depende de eixo + lâmina |

**Opcionais (checkboxes):** Caixa automatizador · Fechamento frontal · Fechamento em L · Fechamento em U · Portinhola · Alçapão · Painel lateral

### 3. Acabamento
Fonte prints: `11-acabamento*.png`, `13-fita-pvc-cores.png`.

| Campo | Tipo | Print |
|---|---|---|
| Acabamento | select | **Galvanizada natural** · Pintura eletrostatica |
| Trava-lâminas | checkbox | default ligado (config); pode desmarcar |
| Soleira | select | **Soleira** |
| Fita PVC | checkbox + cor | ligado; cores: Preto · Branco · Cinza |
| Borracha para soleira | checkbox | ligado |
| Central 220v + 2 controles | checkbox | ligado |
| Obs. internas | textarea | **só fábrica** — não vai no PDF cliente |

Botão: **Ver valor e continuar →** (dispara o cálculo ao ir para Detalhes).

### 4. Detalhes
- Vendedor (select; print: Lucas)
- Ações: WhatsApp · PDF · Ordem fab. · Salvar
- **Validação:** se faltar lâmina/motor (ou testeira/eixo), aviso amarelo: *“Preencha as abas 'Porta' (lâmina e motor) para calcular.”* — **sem BOM/totais**
- Print `14-detalhes-sem-calc.png` = esse estado (cálculo ainda não rodou)

**Aceite:** calc local; salvar; listagem.  
**Pendente:** 1 print de Detalhes **com** BOM + valorFinal após preencher Kit Testeira + Eixo (+ motor se a UI exigir).

---

## F. Outros orçamentos

| Tela | Destaques | Aceite |
|---|---|---|
| Revendedor | mesma porta + margemParceiro | preço parceiro |
| Materiais | grade itens, tipo preço, imposto 8%, desconto | totais corretos |
| Serviços | CNAE LC116, condições, imposto 6% | imposto serviço |
| Listagem | busca, status, tipo, vendedor, datas | filtros |
| Gestão | custo × venda × margem | serviços sem custo catálogo |

---

## G. Produção e Expedição

| Tela | Destaques |
|---|---|
| OF Kanban | Aguardando Fabricação → Em Fabricação → Aguardando Entrega → Entregue |
| Listagem OP | busca número/cliente/vendedor |
| Expedição | mesmos status; pacotes; etiquetas QR + código de barras |

Regra: OF gerada ao **aprovar** orçamento.

---

## H. Vendas e Financeiro

| Tela | Destaques |
|---|---|
| Vendas | busca, status, período, + Nova venda |
| Contas a Receber | pills status; + lançamento (Pix, recorrente, conta, centro custo) |
| Contas a Pagar | geradas por compra |
| Relatórios / Conciliação / Metas | stubs OK no MVP escolar |
| Config financeiro | contas e centros de custo |

---

## I. Compras e Estoque

### Compras
- Regra: gera **Contas a Pagar**  
- Modal: fornecedor, número, data, forma (Boleto/Pix/Transferência/Cartão/Dinheiro), parcelas, itens  

### Estoque
- Entrada: compras / aprovar orçamento  
- Saída: OF  
- Ajuste manual: qtd +/− ; uso produção; + novo produto  

### Cadastros
Fonte: `captures/prints-cadastros/` + `captures/cadastros-seed.json`.

Abas: Clientes · Fornecedores · Produtos · Serviços · Transportadoras  
Busca (cliente/fornecedor/transportadora): nome, telefone ou cidade.

| Entidade | Campos do modal |
|---|---|
| **Cliente / Fornecedor / Transportadora** | Nome/Razão · CPF/CNPJ · IE · Tel · Tel2 · E-mail · Endereço · Nº · Complemento · Bairro · Cidade · UF · CEP · Pessoa contato · Observações → Cancelar / Salvar |
| **Produto** | Nome · Unidade (default un) · Estoque mínimo · SKU · GTIN/EAN · NCM · Categoria · Descrição · IPI% · PIS% · COFINS% → Cancelar / Cadastrar |
| **Serviço** | CNAE (busca) · Descrição · Unidade M.O. (Hora/Unidade/Diária/Metro/m²/Kit/Visita) · Valor R$ → Cancelar / Cadastrar |

Nota: Cliente = Fornecedor = Transportadora (mesmo formulário). Sem campo de frete extra na transportadora.

---

## J. RH e Pintura

Fonte RH: `captures/prints-rh/` + `captures/rh-seed.json`.

### RH — abas
Funcionários · Folha de Pagamento · Faltas · Férias · Calendário

### Novo funcionário (modal completo)

**Dados pessoais:** Nome · CPF · RG · Nascimento · Sexo · Estado civil · Tel · Tel2 · E-mail  

**Endereço:** Endereço · Número · Bairro · Cidade · UF · CEP  

**Contrato e remuneração:**
- Cargo · Departamento  
- Tipo contrato: **CLT** (select)  
- Admissão · Demissão (se houver)  
- Salário base · Pagamento: **Mensal**  
- Carga horária semanal default **44**  
- Dependentes IRRF default **0**  
- Vale-alimentação · Plano saúde (desconto) · Vale-transporte (desconto)  
- Checkbox: *Recebe vale-transporte (desconto entra automaticamente na folha)*

**Bancários/trabalhistas:** PIS/PASEP · CTPS nº/série · Banco · Agência · Conta · Pix  

**Observações** → Cancelar / Salvar

### Folha de Pagamento
- Aviso: tabelas INSS/IRRF **2026** (conferir contador)  
- Modal **Gerar nova folha:** competência (mês/ano) · Tipo = Mensal | 13º 1ª parcela | 13º 2ª parcela  
- Gera item por funcionário ativo CLT/temporário com INSS, IRRF, FGTS (ajustável antes de fechar)

### Faltas
- Lançar: Funcionário · Data · Tipo · Horas (se atraso/saída) · Descrição  
- Tipos: Falta injustificada · Falta justificada · Atestado médico · Atraso · Saída antecipada  
- Checkbox default: *Descontar dia na folha (faltas injustificadas)*  
- Lista: Funcionário | Data | Tipo | Horas

### Pintura
Fonte: `captures/prints-pintura/` + `captures/pintura-seed.json`.

**Abas:** Agenda · Orçamento de Pintura  

**Agenda:** calendário mensal (navegação ←/→); dias com slots de cores/jobs (print Jul/2026 vazio).  

**Novo orçamento de pintura (modal):**

| Campo | Nota |
|---|---|
| Número | ex. P-001 |
| Vendedor | default usuário logado (Lucas) |
| Nome do cliente | |
| WhatsApp do cliente | |
| Nome do fornecedor | full width |
| Cor | ex. Branco |
| Código RAL | ex. RAL 9010 |
| Unidade de medida | default **Metro quadrado (m²)** |
| Área | acompanha a unidade |
| Valor unitário (R$) | |
| Valor total (R$) — **editável** | tipicamente área × unitário, mas override manual |
| Observação | opcional |

Botões: **+ Adicionar** · Cancelar.

---

## Ordem sugerida de build (quando for implementar)

1. Config + Materiais/Motores + Config. Cálculo  
2. Orçamento Porta + Listagem + PDF  
3. Materiais/Serviços/Revendedor + Estoque/Compras  
4. Produção/Expedição/Vendas/Financeiro/RH/Pintura  

**Visual:** design system próprio (não copiar Denara).
