# Denara — análise funcional (Fase 0)

Documento mestre da especificação. **Somente documentação** (sem app).

| Doc | Conteúdo |
|---|---|
| [README.md](README.md) | Índice do pacote docs |
| [fluxos.md](fluxos.md) | Comunicação entre telas + APIs |
| [regras-calculo.md](regras-calculo.md) | Fórmulas e cadeia de valor |
| [telas-inventario.md](telas-inventario.md) | Spec de cada tela |
| [selects-resumo.md](selects-resumo.md) | Opções dos selects |
| [captures/](captures/) | JSON brutos do scrape |

**Data scrape:** 2026-07-29  
**Auth:** OK  
**Testes:** 12/12 PASS ([`captures/testes-resultados.json`](captures/testes-resultados.json))  
**Prontidão para build:** ver **[validacao-prontidao.md](validacao-prontidao.md)** → **SIM para MVP**.

---

## Arquitetura

- Front: SPA em denarasistemas.com  
- API: `candid-mandazi-714723.netlify.app/api` + Bearer  
- Calc porta: `POST /api/calcular` + `x-api-key`  
- Catálogo: `GET /api/catalogo` → `{ config_empresa, config_custos, servicos, materiais, motores }`

Detalhes de endpoints e fluxos: **[fluxos.md](fluxos.md)**.

---

## Regras (resumo)

1. `preco = custo / (1 - margem/100)`  
2. Largura efetiva = vão + matriz(instalação × guia)  
3. Motor/eixo por faixas de área; upgrade por altura da testeira  
4. Eixo comprimento ≈ lâminas + offset (−4 cm)  
5. Trava: 1 par a cada 7 lâminas  
6. Porta: BOM → fabricação (margem) → venda (+ inst/frete) → imposto 8% → valorFinal  
7. Materiais: margem + imposto venda; Serviços: imposto serviço 6%  

Completo: **[regras-calculo.md](regras-calculo.md)**.

### Cenário API validado (3,50 × 2,80)

`valorFinal` ≈ **R$ 4.260,16** | Motor AC 200kg | Eixo 114mm | 21 pares trava  
Arquivo: [`captures/calc-retry.json`](captures/calc-retry.json)

---

## Telas e selects

Inventário completo: **[telas-inventario.md](telas-inventario.md)**  
Selects: **[selects-resumo.md](selects-resumo.md)** + JSON completo em captures.

Ordem de calibração: Config → Materiais/Motores → Config. Cálculo → só então Orçamento.

---

## Fora deste pacote

- Implementar UI/React do SystemOrc  
- Copiar visual Denara  
- Versionar senhas ou API keys  

Quando for codar: usar estes MDs + `selects.json` como seed de enums/catálogos.
