# Regras de cálculo completas

Validado por prints + testes T01–T12 + resposta real `POST /api/calcular`  
Arquivos: [`captures/testes-resultados.json`](captures/testes-resultados.json), [`captures/calc-retry.json`](captures/calc-retry.json).

A seção 4 descreve a referência histórica da API original. No Gestão Portas, a apuração atual usa **materiais + custo fixo + frete** para a fabricação, conforme a [documentação oficial](../DOCUMENTACAO-SISTEMA.md). A instalação é somada à venda, que é a base de imposto e comissão. Um custo fixo alterado manualmente em **Medidas** tem prioridade sobre o padrão, incluindo zero; sem ajuste manual, propostas novas ou em andamento usam o padrão atual. Frete informado em Medidas mantém a prioridade existente.

A apuração usa a faixa de área e o limite de altura para selecionar o motor. O custo do eixo é seu comprimento em metros multiplicado pelo valor de **Eixo de aço** (`eixo`) no catálogo de Materiais e Valores. O tubo de afastamento tem linha e custo próprios. A ausência de custo positivo em um componente utilizado interrompe o cálculo até que o catálogo tenha o valor.

As medidas, o motor e o eixo são definidos por porta. A composição agrega os componentes para a quantidade de portas, com custos unitários nas unidades do catálogo. Frete, custo fixo (incluindo a solda legada) e instalação são aplicados uma vez ao pedido. Para o metalão 40×30, divida 6 m pela altura do montante, arredonde para baixo para obter as peças inteiras por barra e arredonde para cima a quantidade de barras necessárias para o pedido. Montantes acima de 6 m exigem revisão. Kits com central 220 V inclusa dispensam a linha avulsa.

---

## 1. Preço de catálogo (Materiais e Valores)

Margens só em **Configurações → Margens** (ocultas no orçamento e na grade).

```
precoCliente  = custo / (1 - margemCliente/100)
precoParceiro = custo / (1 - margemParceiro/100)
```

| Teste | Entrada | Esperado | Resultado |
|---|---|---|---|
| T01 | custo 150, margem 25% | 200 | PASS |

Override por item: botão “Padrão” no preço parceiro.

---

## 2. Impostos e extras (Configurações gerais)

Fonte: prints `captures/prints-config-gerais/` (abas Empresa · Margens · Custos · Impostos · Prazos).

| Aba | Campo | Valor print | Onde usa |
|---|---|---|---|
| Margens | Margem cliente final | **25%** | porta + materiais (cliente) |
| Margens | Margem parceiro / revendedor | **25%** | orçamento revendedor |
| Custos | Comissão vendedor padrão | **5%** | comissão sobre `valorVenda` |
| Imposto de Venda | Imposto de Venda (%) | **8%** | porta + materiais |
| Imposto de Serviço | Imposto de Serviço (%) | **6%** | **só** orçamento de serviços (no lugar do imposto de venda) |
| Prazos | Prazo entrega padrão | **20 dias úteis** | PDF / WhatsApp (opções: 15 / 20 / 30 / Sob consulta) |
| Prazos | Validade da proposta | **30** dias | PDF / WhatsApp |
| Prazos | Desconto à vista | **5%** | se condição “Pagamento à vista” |
| Prazos | Formas aceitas | Pix, Cartão crédito, Boleto | orçamento / PDF |
| Prazos | Mostrar venda por item no PDF | **desligado** | lista de peças |

Regras de UI (prints):
- Margens **só** se alteram nesta aba; ficam ocultas nos orçamentos e em Materiais/Motores.
- Cores da aba Empresa afetam menu/botões; **não** afetam PDF/etiquetas.

No Gestão Portas, **Instalação**, **Frete** e **Custo fixo** são editáveis em **Medidas**. As capturas históricas abaixo utilizam os campos e valores da API original.

Seed: [`captures/config-gerais-seed.json`](captures/config-gerais-seed.json).

---

## 3. Dimensões da porta

Fonte: prints **Configuração de Cálculo** (`captures/prints-config/`) + suite API.

### 3.1 Área

```
area = larguraVao * alturaVao
```

Cenário base: 3,50 × 2,80 → **9,8 m²** (T02).

### 3.2 Ajuste de largura (cm) por instalação × guia

| Tipo \ Guia | 5 | 6 | 7 | 9 | 12 |
|---|---|---|---|---|---|
| Mista | -3 | -2 | -1 | 1 | 4 |
| Entre paredes | -12 | -12 | -12 | -12 | -12 |
| Atrás do vão | **6** | **8** | **10** | 14 | 20 |

```
larguraEfetiva = larguraVao + ajusteCm/100
```

Aplicar no **front** antes do POST (`orc.largura` = largura efetiva).

| Teste | Caso | Esperado | Resultado |
|---|---|---|---|
| T02 | Atrás do vão + guia 7 | +10 cm → 3,60 m | PASS |
| T03 | Mista + guia 7 | -1 cm | PASS |
| T04 | Entre paredes | -12 cm | PASS |

### 3.3 Motor recomendado (faixas por área m²)

Base: **Área (m²)** (alternativa: Peso kg).  
Aviso UI: motores a partir de **800 kg** usam encaixe de testeira diferente.

| De | Até | Motor |
|---|---|---|
| 0 | 12 | AC 200kg |
| 12 | 18 | AC 300kg |
| 18 | 26 | AC 400kg |
| 26 | 33 | AC 500kg |
| 33 | 39 | AC 600kg |
| 39 | 46 | AC 700kg |
| 46 | 52 | AC 800kg |
| 52 | 60 | AC 1000kg |
| 60 | 80 | AC 1300kg |
| 80 | 999 | AC 1500kg |

### 3.3.1 Altura máxima da porta (upgrade automático)

Se altura da porta > limite da testeira do motor, sobe para o próximo motor da tabela.

| Testeira | Altura máx. (m) |
|---|---|
| 200kg | 3,5 |
| 300kg | 5 |
| 400kg | 6 |
| 500–1500kg | 7,5 |
| Fora da lista | **7,5** (padrão) |

### 3.3.2 Altura da testeira (cm) — espaço físico

Usada no orçamento e na OF (altura do fechamento frontal sugerida).

| Testeira | Altura (cm) |
|---|---|
| 200kg | 32 |
| 300kg | 36 |
| 400kg | 36 |
| 500kg / 600kg | 42 |
| 700kg / 800kg | 45 |
| 1000 / 1300 / 1500kg | 50 |

### 3.3.3 Transpasse / soma do rolo (cm)

Acrescenta lâmina enrolada no rolo → afeta qtd de lâminas.

| Capacidade | Transpasse |
|---|---|
| 200–600kg | 60 cm |
| 700–1500kg | 90 cm |

### 3.4 Eixo recomendado

Base: Área (m²).

| De | Até | Eixo |
|---|---|---|
| 0 | 18 | 4,5" — 114mm |
| 18 | 33 | 5,5" — 140mm |
| 33 | 46 | 6,5" — 165mm |
| 46 | 999 | 8,5" — 220mm |

Override: largura máxima antes de exigir eixo > 114 mm = **5,99 m**.

### 3.5 Comprimento do eixo

Config: offset vs lâminas = **−4 cm**  
(`compEixo ≈ larguraLamina − 0,04`).

### 3.6 Trava-lâminas

- Checkbox “Usar trava-lâminas nos orçamentos”: **ligado**
- 1 par a cada **N = 2** lâminas (print atual; antes estava documentado N=7 por engano)
- API cenário ~41 lâminas → **21 pares** ≈ ceil(41/2) — bate com N=2

### 3.7 Outros params Config. Cálculo

| Param | Valor print |
|---|---|
| Aba mergulho sem/com portinhola | 5 cm / 5 cm |
| Qtd aba por porta | 2 |
| Tubo afastamento | tamanho = vão; qtd = **2** |
| Fechamento frontal ajuste largura | 0 cm |
| Frete (config cálculo) | Taxa fixa **R$ 0** (frete do orçamento ainda pode vir de `config.frete` / custos) |

---

## 4. Cadeia de valor — Porta Completa (referência histórica da API original)

Validado em scraping visível + probe (`calc-suite-resultados.md`, `calc-probe-fields.json`).

Cenário: 3,50×2,80, guia 7, config `{ margem:25, impostoPadrao:8, comissaoPadrao:5, instalacao:1500, frete:350, solda:280 }`.

| Campo API | Valor |
|---|---|
| custoMateriais | 1160.04 |
| custoSolda | 280 |
| custoFrete | 350 |
| custoInstalacao | 1500 |
| custoTotal | 1790.04 |
| valorFabricacao | ~2270.05 |
| valorVenda | ~3770.05 |
| comissaoPerc / comissao | 5% / ~188.50 |
| impostoPerc / imposto | 8% / ~301.60 |
| valorFinal | ~4260.16 |

### Fórmulas (fechadas nos números)

```
valorFabricacao = (custoMateriais + custoSolda) / (1 - margem/100) + custoFrete
valorVenda      = valorFabricacao + custoInstalacao
comissao        = valorVenda * comissaoPadrao/100
imposto         = valorVenda * impostoPadrao/100     // 0 se impostoPadrao omitido
valorFinal      = valorVenda + imposto + comissao
```

Provas:
- solda sobe a fab **com margem** (delta solda / 0,75)
- frete sobe a fab **1:1** (sem margem)
- instalação sobe a venda **1:1** (sem margem)

### Onde passam os parâmetros no POST `/calcular`

| Dado | Onde enviar | Observação |
|---|---|---|
| L×A, guia, motor, lâmina… | `orc` | `orc.instalacao/frete/solda` **são ignorados** |
| instalação, frete, solda, margem, imposto, comissão | `config` | sem isso a API usa defaults internos (~1500/350/280) |
| matriz instalação×guia | **local (front)** | API devolve `tc.ajuste=0`; envie `orc.largura` já efetiva |

**Atenção:** `config.instalacao/frete/solda = 0` é tratado como “ausente” e a API cai no default (não zera). No clone local, `0` deve zerar de verdade.

```
larguraEfetiva = larguraVao + ajusteCm/100   // matriz §3.2
orc.largura = larguraEfetiva                 // aí a API usa
```

### Interpretação da cadeia

1. Front aplica **ajuste de largura** e monta `orc` + `config` (serviços/impostos).  
2. API monta **BOM** a custo.  
3. `valorFabricacao` = margem sobre (materiais + solda) + frete.  
4. `valorVenda` = fab + instalação.  
5. Comissão e imposto sobre venda.  
6. `valorFinal` = venda + imposto + comissão.  
7. Front pode ainda aplicar **desconto %/R$** e **desconto à vista**.

### BOM (amostra API)

- Motor AC 200kg × 1  
- Guia lateral 7 × 2 (tam. ~2,85 m)  
- Trava-lâminas × 21 pares  
- Fita PVC  
- Eixo 4,5" — 114mm (~3,46 m)  
- Soleira, Borracha soleira  
- Central 220v + 2 controles  
- Solda, Frete, Instalação (serviços)

Payload obrigatório: `orc`, `materiais`, `motores` (com `cap`), `config`, `regrasCalculo` (T12).

---

## 5. Orçamento de Materiais

```
precoLinha = precoComMargem(custo, margemTipo)   // Cliente Final ou Parceiro
totalLinha = precoLinha * quantidade
subtotal   = soma(totalLinha)
imposto    = subtotal * impostoVenda/100
total      = subtotal + imposto - desconto
```

| Teste | Esperado | Resultado |
|---|---|---|
| T08 custo150 qtd1 margem25 imposto8% | total 216 | PASS |

---

## 6. Orçamento de Serviços

```
subtotal = soma(qtd * valorUnitario)
imposto  = subtotal * impostoServico/100   // NÃO usa imposto de venda
total    = subtotal + imposto - desconto
```

| Teste | Esperado | Resultado |
|---|---|---|
| T09 subtotal 100, imposto 6% | 6 | PASS |

CNAE: código LC 116/2003 + descrição.

---

## 7. Orçamento de Pintura

Fonte print: `captures/prints-pintura/02-novo-orcamento.png`.

```
valorTotal ≈ area * valorUnitario   // campo total é EDITÁVEL (override manual)
```

Campos do modal: número, vendedor, cliente, WhatsApp, fornecedor, cor, RAL, unidade (default m²), área, unitário, total, obs.  
Agenda: calendário mensal de cores (aba separada).

---

## 8. Resumo dos testes

| ID | Cenário | Status |
|---|---|---|
| T01 | Margem 25% → preço 200 | PASS |
| T02 | Área 9,8 + ajuste +10 | PASS |
| T03 | Mista −1 | PASS |
| T04 | Entre paredes −12 | PASS |
| T05 | BOM/trava após calc API | PASS |
| T06 | Eixo/motor no calc | PASS |
| T07 | Upgrade motor por altura | PASS |
| T08 | Materiais + imposto 8% | PASS |
| T09 | Serviços imposto 6% | PASS |
| T10 | valorFinal numérico | PASS |
| T11 | Listagem acessível | PASS |
| T12 | Payload calc completo | PASS |

**Total: 12/12**
