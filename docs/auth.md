# Auth

## Descrição
Login do produto GP Portas e sessão JWT/cookie da empresa.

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
- Login (marca GP Portas em destaque e card central). No celular, o texto explica como adicionar o aplicativo à tela inicial.

## Componentes
Card, Input, Label, Button, Sonner

## Estados
Loading no submit · Erro de credenciais (401) · Banco indisponível (503) · Campos inválidos

## Ações
Entrar · Logout

## Regras
Senha hasheada (bcrypt) · Rotas (app) exigem sessão · A tela de login não traz e-mail nem senha preenchidos · Usuário novo exige senha de pelo menos 8 caracteres (não há senha padrão) · Banco fora do ar responde 503 "Banco de dados indisponível", nunca "Credenciais inválidas"

O administrador inicial vem de `ADMIN_EMAIL` e `ADMIN_PASSWORD` no `web/.env`. Sem essas variáveis, o seed usa `admin@admin.com` / `admin123`. Troque a senha no primeiro acesso.

Em produção, `AUTH_SECRET` é obrigatório (chave longa, diferente do placeholder do `.env.example`). Sem ele o login responde erro de configuração e as páginas autenticadas não assinam sessão.
