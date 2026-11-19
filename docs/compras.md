# Compras

## Descrição
Entrada de mercadorias com títulos a pagar.

## Objetivo
Reabastecer estoque e gerar obrigações.

## Usuários
Compras, financeiro.

## Fluxo
Nova compra → itens → parcelas → estoque + contas pagar

## Telas
- /compras

## Componentes
Sheet/Form, DataTable, Select fornecedor

## Estados
Validação · Empty · Loading

## Ações
Criar · Editar · Excluir · Ver pagar

## Regras
Service criarContasPagar · entrada estoque
