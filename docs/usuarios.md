# Usuários

## Descrição
Contas de acesso e permissões de abas.

## Objetivo
Controlar quem vê cada módulo.

## Usuários
Admin.

## Fluxo
CRUD usuário · perfil · checkboxes de abas · menu filtra

## Telas
- /usuarios

## Componentes
DataTable, Sheet, Checkbox group

## Estados
Validação · Empty

## Ações
Criar · Editar · Excluir · Reset senha

## Regras
Senha bcrypt, obrigatória na criação (mínimo 8 caracteres) · abas JSON filtram o menu, as páginas, as APIs autenticadas e as server actions · lista vazia ou ausente mantém acesso total · sem a aba a API responde 403
