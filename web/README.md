# Gestão Portas — Web

ERP de portas automáticas — Next.js 15 + Prisma + Ant Design v6.

## Setup

```bash
cd web
npm install
npx prisma db push
npm run db:seed
npm run test:calc
npm run dev
```

- http://localhost:3000
- Login: `oficina@systemorc.local` / `131201`

Configure no `.env` o domínio usado no link público do orçamento:

```env
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

## Shell

- Sidebar persistente (desktop) + drawer (mobile)
- Tema Ant Design com a marca (vermelho #C62828 + grafite), em `src/theme/tokens.ts`
- Patterns em `src/components/patterns` e `src/components/ModuleFrame.tsx`; páginas server importam antd por `src/components/ui/antd.tsx`

## Módulos

Dashboard · Propostas (PDF/Excel/logo) · Gestão · Vendas · Produção · Expedição · Compras · Estoque · Pintura · Financeiro (receber/pagar/relatórios/conciliação/metas) · Cadastros · RH · Configurações · Usuários

## Docs UX

Ver `../docs/ux-index.md` e checklist `../docs/aceitacao-comercial.md`.

## Uploads

Arquivos em `public/uploads/` (logo empresa/cliente).

## Solução de problemas

### `Can't reach database server at 127.0.0.1:5432`

Checar nesta ordem:

1. **Serviço do PostgreSQL** (PowerShell):
   ```powershell
   Get-Service postgresql-x64-18
   ```
2. **Estado da conexão pela própria API** — responde sem exigir login:
   ```bash
   curl -i http://localhost:3000/api/health
   ```
   `200 {"ok":true,"db":"up"}` = banco no ar; `503` = banco fora.
3. **Log do servidor**, em `<pasta de instalação do PostgreSQL>/18/data/log/`.

A `DATABASE_URL` aponta para `127.0.0.1` (e não `localhost`) para evitar a
resolução IPv6-primeiro do Windows, e carrega estes parâmetros:

| Parâmetro | Valor | Por quê |
|---|---|---|
| `connect_timeout` | `15` | O padrão do Prisma é 5 s e estourava no handshake com disco lento |
| `pool_timeout` | `20` | Espera por conexão livre no pool |
| `connection_limit` | `5` | Evita estouro de pool com o HMR do `next dev` |

Com o banco fora, toda a API responde `503` com a mensagem
"Banco de dados indisponível. Verifique se o PostgreSQL está rodando." em vez de
`500` com stack trace, e a tela de login mostra essa mensagem em vez de culpar as
credenciais. As páginas protegidas caem no error boundary de `src/app/(app)/error.tsx`.
