# Gestão Portas

Documentação em `docs/` + app MVP em `web/`.

## App (Next.js + Postgres)

```bash
cd web
npm install
npx prisma db push
npm run db:seed
npm run test:calc
npm run dev
```

- URL: http://localhost:3000  
- Login inicial (seed): `admin@admin.com` / `admin123` — **troque a senha no primeiro acesso**  
- O seed lê `ADMIN_EMAIL` e `ADMIN_PASSWORD` do `web/.env`. Se não estiverem definidos, usa esse par.  
- `.env`: `DB_HOST`, `DB_PORT`, `DB_NAME=systemorc`, `DB_USER`, `DB_PASSWORD`, `AUTH_SECRET` (obrigatório em produção)

Fluxo: Oficina → Nova proposta → Medidas → Acabamento → Apuração → Proposta comercial → Ficha.

A etapa **Proposta comercial** (`/propostas/[id]/documento`) monta o PDF enviado ao cliente (itens, logo, cor, condições e aceite) em cima do orçamento já apurado. O valor da Denara (`valorFinal`) não muda ao salvar o PDF. Detalhes em [docs/orcamento.md](docs/orcamento.md).

## Docs

Comece em **[docs/README.md](docs/README.md)**.
