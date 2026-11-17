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
- Login: `oficina@systemorc.local` / `131201`  
- `.env`: `DB_HOST`, `DB_PORT`, `DB_NAME=systemorc`, `DB_USER`, `DB_PASSWORD`

Fluxo: Oficina → Nova proposta → Medidas → Acabamento → Apuração → Ficha.

## Docs

Comece em **[docs/README.md](docs/README.md)**.
