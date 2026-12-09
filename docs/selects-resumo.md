# Resumo dos selects (seed)

Fonte: docs/captures/selects.json.

Selects nativos HTML. Dropdowns custom do React (muitos no orçamento) não aparecem aqui — use também os prints e o catálogo.

## Enums e filtros por tela

### Listagem de Orçamentos

1. Todos · Aprovados · Aguardando · Recusados
2. Todos os tipos · Consumidor final · Revenda · Materiais · Serviços
3. Todos os vendedores · Lucas

### Produção

1. Todos · Aprovados · Aguardando · Recusados
2. Todos os tipos · Consumidor final · Revenda · Materiais · Serviços
3. Todos os vendedores · Lucas

### Vendas

1. Todos os status · Ativa · Cancelada

### Materiais e Valores

1. Tubo de afastamento · Guia · Eixo · Opcional · Componente · Elétrica · Pintura · Mão de obra

Unidades (todas as linhas do catálogo): un, m, m², kit, par, kg, g, mg, mm, cm

### Configuração de Cálculo

1. Tubo de afastamento · Guia · Eixo · Opcional · Componente · Elétrica · Pintura · Mão de obra

### Orçamento/Porta

1. Tubo de afastamento · Guia · Eixo · Opcional · Componente · Elétrica · Pintura · Mão de obra

### Orçamento Porta Completa (prints wizard)

| Select | Opções |
|---|---|
| Posição do eixo | Aparente (porta diminui) · Escondido (porta sobe) |
| Tipo de instalação | Mista · Entre paredes · Atrás do vão |
| Guia lateral | 5 · 6 · 7 · 9 · 12 cm |
| Tubo afastamento | 40×40 · 40×60 · 40×80 |
| Lado do motor | Direito · Esquerdo · A decidir |
| Lâmina | Lisa Ch.20/22/24 · Transvision Ch.20/22/24 · Porta mista |
| Kit Testeira | Sem Testeira · 200kg—32cm … 1500kg—50cm |
| Eixo | 4,5"/114 · 5,5"/140 · 6,5"/165 · 8,5"/220 |

Serviços no passo Porta (inputs R$): Instalação · Frete · Solda (defaults print 1500 / 350 / 280).

### Orçamento/Acabamento

1. Tubo de afastamento · Guia · Eixo · Opcional · Componente · Elétrica · Pintura · Mão de obra

### Orçamento/Detalhes

1. Tubo de afastamento · Guia · Eixo · Opcional · Componente · Elétrica · Pintura · Mão de obra

## Selects documentados nos prints (não nativos / custom)

- Posição do eixo: Aparente (porta diminui) · Escondido (porta sobe)
- Tipo de instalação: Mista · Entre paredes · Atrás do vão
- Guia lateral: 5 · 6 · 7 · 9 · 12 cm
- Tubo afastamento: 40x40 · 40x60 · 40x80
- Lado do motor: Direito · Esquerdo · A decidir
- Acabamento: Galvanizada natural · Pintura eletrostática (+ cor)
- Forma pagamento (compras/financeiro): Boleto · Pix · Transferência · Cartão · Dinheiro
- Status financeiro: Todas · Pendente · Pago · Atrasadas · Vencendo hoje · Vencendo na semana
- Status OF/Expedição: Aguardando fabricação · Em fabricação · Aguardando entrega · Entregue
- Margens: 1%–30% (select)
- Prazo entrega: 15 / 20 / 30 dias úteis · Sob consulta
- Folha tipo: Mensal · 13º 1ª parcela · 13º 2ª parcela
- Falta tipo: injustificada · justificada · atestado · atraso · saída antecipada
- Catálogo: ver `captures/catalogo-dump.json` (26 materiais, 14 motores)

## Forms capturados no gap-fill

### Novo cliente / Novo fornecedor
Nome/Razão, CPF/CNPJ, IE, Telefone, Telefone 2, E-mail, Endereço, Número, Complemento, Bairro, Cidade, UF, CEP, Contato, Observações

### Novo produto
Nome, Unidade, Estoque mínimo, SKU, GTIN/EAN, NCM, Categoria, Descrição, IPI%, PIS%, COFINS%

### Novo serviço
CNAE, Descrição, Unidade (Hora/Unidade/Diária/Metro/Metro quadrado/Kit/Visita), Valor R$

### Nova transportadora
Mesmo schema de Cliente/Fornecedor (sem campo frete extra no modal)

### Nova venda
Número, Cliente, Valor total, Centro de custo, Condição pagamento, Formas (Pix/Cartão/Boleto/Dinheiro/Débito + % + vencimento), Cidade, UF
