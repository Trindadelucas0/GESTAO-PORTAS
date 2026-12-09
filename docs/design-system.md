# Design System — Gestão Portas

UI construída sobre **Ant Design v6**. Não há Tailwind nem shadcn/ui no projeto:
layout, espaçamento e grid vêm do próprio antd (`Layout`, `Row/Col`, `Space`, `Flex`).

## Marca

O produto usa **GP Portas** e o ícone GP de `web/src/app/icon.png` no login, no navegador e no aplicativo instalado no celular.

A empresa usa o nome e a logo de **Configurações → Empresa** depois do login. Sem imagem configurada, a interface mostra as iniciais do nome cadastrado. O nome desta instalação é GP Portas, então as iniciais são GP.

`src/components/Brand.tsx` mantém componentes separados para produto e empresa. Nas telas autenticadas do computador, duas aplicações decorativas da empresa ficam nos cantos inferiores, sem interação e ocultas na impressão. No celular elas ficam ocultas. Links e PDFs usam a marca da empresa como principal e a assinatura pequena “Gerado por GP Portas”. O manifesto instalável fica em `web/src/app/manifest.ts`.

## Tokens

Definidos em `web/src/theme/tokens.ts` e aplicados pelo `ConfigProvider`.

| Token | Valor | Uso |
|---|---|---|
| `colorPrimary` | `#C62828` | Vermelho da engrenagem — ações primárias, links, destaques |
| grafite | `#262626` | Sider e textos fortes |
| `colorSuccess` | `#15803D` | Pago / recebido / em dia |
| `colorWarning` | `#B45309` | Pendente / aguardando |
| `colorError` | `#C62828` | Vencido / excluir |
| `colorBgLayout` | `#F4F5F7` | Fundo das páginas |
| `borderRadius` | `6` | Cantos |
| Fonte | Archivo (texto) · Barlow Condensed (marca) | `src/app/layout.tsx` |

Gráficos usam `CHART_COLORS` do mesmo arquivo (recharts).

CSS global (`src/app/globals.css`) traz apenas reset, variáveis de marca,
a animação `page-enter`, a classe `.tabular` e as regras de impressão
(`.no-print` some na ficha e no orçamento público).

## Providers

`src/components/providers/AntdProvider.tsx`:
`AntdRegistry` (SSR do cssinjs) → `ConfigProvider` (locale pt-BR, tema, mensagens
de validação) → `App` do antd, que fornece `message` / `modal` / `notification`.

Feedback de tela usa `useFeedback()` (`src/lib/feedback.ts`) — substituto do antigo
`toast` do sonner.

## Fronteira server → client

O build CJS do antd coloca `"use strict"` antes de `"use client"`, então o Next
**não** reconhece o pacote como client boundary. Regras:

- Página server só importa antd via `src/components/ui/antd.tsx`.
- `columns` com `render`, `renderItem` e qualquer função de UI ficam em arquivo
  `"use client"` — por isso listagens server têm um `*Table.tsx` irmão
  (ex.: `PropostasTable`, `TitulosTable`) e dados puros via `ValueTable`.
- Server actions podem ser passadas como prop normalmente.

## Componentes base

`Button` · `Input` / `InputNumber` / `Select` / `DatePicker` / `Switch` / `Checkbox` ·
`Form` · `Table` · `Card` · `Tabs` · `Modal` · `Drawer` · `Dropdown` · `Tag` ·
`Statistic` · `Steps` · `Descriptions` · `Empty` · `Result` · `Alert` · `Popconfirm` ·
`Segmented` · `Upload` · `Calendar`

## Patterns (`src/components/patterns` e `src/components/ModuleFrame.tsx`)

| Pattern | Base |
|---|---|
| `ModuleFrame` / `PageHeader` | `Flex` + `Typography` + `Space` |
| `KpiStrip` | `Row/Col` + `Card` + `Statistic` |
| `DataTable` | `Table` com densidade média, scroll-x e paginação acima de 20 linhas |
| `ValueTable` | tabela declarativa (colunas como dados) para páginas server |
| `SimpleList` | lista de duas colunas (o `List` do antd está depreciado na v6) |
| `StatusBadge` / `StatusPill` | `Tag` com tom derivado do status |
| `FormCard` / `FormSection` | `Card` |
| `MoneySummary` | `Card` + linhas label/valor |
| `ActionBar` | `Affix` + `Card` (some na impressão) |
| `PageSplit` | `Row/Col` 16/8 com lateral sticky |
| `Field` | label + controle + erro/hint |
| `CrudDialog` / `ListToolbar` / `RowActions` | `Modal` / `Input.Search` / `Space` |
| `EditButton` / `DeleteButton` | `Button type="link"` + `Popconfirm` |
| `FilterForm` | filtros por querystring (o `Select` do antd não é campo nativo) |

## Hierarquia de botões

1. `type="primary"` — ação principal da tela (uma por contexto)
2. default — ações secundárias
3. `type="link"` — ações de linha de tabela
4. `danger` — excluir / recusar, sempre com `Popconfirm`

## Estados obrigatórios

Loading (`loading` do Table/Button, `Spin`) · Empty (`Empty` com CTA) ·
Erro (`Alert` / `Result`) · Sucesso (`message.success`) · Submit com `loading`.

## Responsivo

`Sider` colapsável acima de `lg`; abaixo vira `Drawer`. Tabelas rolam na
horizontal (`scroll.x`). Formulários em `Row/Col` com `xs={24}`.
