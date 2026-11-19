# Aceitação comercial — SystemOrc

Checklist "pronto para vender". Atualizado na entrega da redesign UX.

## Critérios

- [x] Telas do menu com shell sidebar consistente
- [x] CRUD propostas (criar, editar via wizard, visualizar, excluir)
- [x] CRUD clientes / estoque / RH / pintura / metas / conciliação
- [x] Navegação proposta→gestão→OF→venda→receber
- [x] Navegação compra→estoque→pagar (fluxo existente + UI)
- [x] Validações básicas de formulário + toasts
- [x] PDF orçamento (`/api/propostas/[id]/pdf`)
- [x] Excel propostas/estoque/financeiro
- [x] Upload logo cliente/empresa (`/api/upload`)
- [x] Persistência PostgreSQL (schema estendido)
- [x] Loading / empty / error nos fluxos principais
- [x] Mobile: drawer do menu
- [x] Rotas legadas redirecionadas

## Fluxos E2E (validar em ambiente local)

1. Login → Dashboard
2. Cadastro cliente → Nova proposta porta → medidas → acabamento → calcular → PDF → Excel
3. Gestão aprovar → OF → avançar status → Expedição + pacote
4. Conta a receber → marcar pago
5. Compra → estoque → contas a pagar
6. RH funcionário → falta → gerar folha
7. Config margem + logo empresa
8. Meta financeira + extrato conciliação

## Como revalidar

```bash
cd web
npm run test:calc
npm run build
npm run dev
```
