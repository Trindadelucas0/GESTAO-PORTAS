# Comunicação entre telas e APIs

Fonte: scraping autenticado 2026-07-29 — [`captures/comunicacao-telas.json`](captures/comunicacao-telas.json), [`captures/network-log.json`](captures/network-log.json).

## Diagrama de efeitos

```mermaid
flowchart TD
  Config[Config e Catalogo]
  OrcPorta[Orcamento Porta]
  OrcMat[Orcamento Materiais]
  OrcSrv[Orcamento Servicos]
  CalcAPI["POST /api/calcular"]
  Listagem[Listagem Gestao]
  OF[Ordem Fabricacao]
  Estoque[Estoque]
  Exp[Expedicao]
  Compra[Compras]
  Fin[Financeiro]
  Venda[Vendas]
  Config --> OrcPorta
  Config --> OrcMat
  Config --> OrcSrv
  OrcPorta --> CalcAPI
  CalcAPI --> OrcPorta
  OrcPorta -->|salvar aprovar| Listagem
  OrcPorta -->|aprovar| OF
  OrcMat -->|aprovar| OF
  OF -->|baixa| Estoque
  OF --> Exp
  Compra -->|entrada| Estoque
  Compra -->|titulo Contas a Pagar| Fin
  OrcPorta -->|gerar venda| Venda
  Venda -->|Contas a Receber| Fin
```

## Contratos por transição

| De | Para | Como | Efeito de negócio |
|---|---|---|---|
| Configurações + Materiais/Motores | Orçamento Porta | estado do app + payload `calcular` | preços, faixas, BOM |
| Orçamento Porta | `POST /api/calcular` | `x-api-key` + JSON `{orc, materiais, motores, config, regrasCalculo}` | `valorFinal`, BOM, motor, eixo |
| Orçamento | Listagem / Gestão | `GET/POST /api/orcamentos*` + Bearer | persiste e filtra |
| Orçamento aprovado | OF | `GET/POST /api/ordens` | card Kanban “Aguardando Fabricação” |
| OF | Estoque | baixa ao fabricar | saída de materiais |
| OF | Expedição | mesmos status da OF | pacotes, QR, código de barras |
| Compras | Estoque + Contas a Pagar | `POST` compras | entrada + título a pagar |
| Vendas | Contas a Receber | lançamento financeiro | título a receber |
| Pintura | Agenda / Orç. pintura | `/api/pintura-*` | cores e orçamentos m² |

## Base URL e auth

- API: `https://candid-mandazi-714723.netlify.app/api`
- Login UI grava `localStorage.denara_auth` (token Bearer)
- Cálculo usa header `x-api-key` (chave embutida no front Denara; no clone escolar usar motor próprio)

## Endpoints observados (GET salvo indicação)

| Endpoint | Módulo |
|---|---|
| `POST /login` | Auth |
| `GET /catalogo` | Materiais, motores, config |
| `GET /clientes` | Cadastros |
| `GET /orcamentos` | Orçamentos porta |
| `GET /orcamentos-materiais` | Orç. materiais |
| `GET /orcamentos-servicos` | Orç. serviços |
| `GET /ordens` | Produção |
| `GET /estoque` | Estoque |
| `GET /vendas` | Vendas |
| `GET /contas-a-receber` | Financeiro |
| `GET /contas-a-pagar` | Financeiro |
| `GET /compras` | Compras |
| `GET /usuarios` | Usuários |
| `GET /perfis-acesso` | Perfis |
| `GET /rh` | RH |
| `GET /pintura-agenda` | Pintura |
| `GET /pintura-orcamentos` | Pintura |
| `GET /financeiro-config` | Contas/centros |
| `GET /conciliacao` | Conciliação |
| `POST /calcular` | Motor porta |

## Forma do catálogo

`GET /catalogo` retorna objeto (não array) com chaves:

- `config_empresa`
- `config_custos`
- `servicos`
- `materiais` (lista)
- `motores` (lista com `cap` obrigatório para o calc)

No scrape bem-sucedido: **26 materiais**, **14 motores**.
