# Auth

## Descrição
Login e sessão JWT/cookie da oficina.

## Objetivo de negócio
Garantir acesso autenticado ao ERP.

## Usuários
Todos (vendedor, gestor, admin).

## Fluxo
1. Acessa /entrar
2. Informa e-mail e senha
3. API valida → cookie de sessão
4. Redirect /dashboard
5. Logout limpa sessão

## Telas
- Login (card central)

## Componentes
Card, Input, Label, Button, Sonner

## Estados
Loading no submit · Erro de credenciais (401) · Banco indisponível (503) · Campos inválidos

## Ações
Entrar · Logout

## Regras
Senha hasheada (bcrypt) · Rotas (app) exigem sessão · Banco fora do ar responde 503 "Banco de dados indisponível", nunca "Credenciais inválidas"
