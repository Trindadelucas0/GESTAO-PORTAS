ALTER TABLE "CategoriaFinanceira"
ADD COLUMN "grupoDre" TEXT;

ALTER TABLE "CategoriaFinanceira"
ADD CONSTRAINT "CategoriaFinanceira_grupoDre_check"
CHECK (
  "grupoDre" IS NULL OR "grupoDre" IN (
    'receita_bruta',
    'deducoes_receita',
    'cmv',
    'despesas_financeiras',
    'despesas_pessoal',
    'despesas_vendas',
    'despesas_administrativas',
    'outras_receitas_operacionais',
    'ir_csll',
    'fora_dre'
  )
);

UPDATE "CategoriaFinanceira" AS categoria
SET "grupoDre" = classificacao.grupo
FROM (VALUES
  ('Recebimento de clientes', 'receita_bruta'),
  ('Transferência entre contas próprias', 'fora_dre'),
  ('Empréstimos e financiamentos', 'fora_dre'),
  ('Aporte de sócios', 'fora_dre'),
  ('Rendimentos financeiros', 'outras_receitas_operacionais'),
  ('Estornos e reembolsos recebidos', 'outras_receitas_operacionais'),
  ('Fornecedores', 'cmv'),
  ('Tarifas bancárias', 'despesas_financeiras'),
  ('Salários e adiantamentos', 'despesas_pessoal'),
  ('Encargos e benefícios', 'despesas_pessoal'),
  ('Pró-labore', 'despesas_pessoal'),
  ('Distribuição de lucros', 'fora_dre'),
  ('Serviços de terceiros', 'despesas_administrativas'),
  ('Contabilidade', 'despesas_administrativas'),
  ('Sistemas e softwares', 'despesas_administrativas'),
  ('Internet e telefonia', 'despesas_administrativas'),
  ('Água e energia', 'despesas_administrativas'),
  ('Comissões sobre vendas', 'despesas_vendas'),
  ('Fretes e entregas', 'despesas_vendas'),
  ('Aluguel e condomínio', 'despesas_administrativas'),
  ('Embalagens e material de expedição', 'cmv'),
  ('Uniformes e EPIs', 'despesas_pessoal'),
  ('Material de escritório', 'despesas_administrativas'),
  ('Limpeza e conservação', 'despesas_administrativas'),
  ('Taxas de cartão e marketplace', 'despesas_vendas'),
  ('Despesas com garantia', 'despesas_vendas'),
  ('Treinamentos e capacitação', 'despesas_pessoal'),
  ('Licenças e alvarás', 'despesas_administrativas'),
  ('Rescisões trabalhistas', 'despesas_pessoal'),
  ('Manutenção e reparos', 'despesas_administrativas'),
  ('Marketing e publicidade', 'despesas_vendas'),
  ('Impostos e tributos', 'deducoes_receita'),
  ('Seguros', 'despesas_administrativas'),
  ('Juros, multas e IOF', 'despesas_financeiras'),
  ('Parcelas de empréstimos', 'fora_dre'),
  ('Fatura de cartão', 'fora_dre'),
  ('Aplicações e capitalização', 'fora_dre'),
  ('Estornos e reembolsos pagos', 'deducoes_receita'),
  ('Alimentação e refeições', 'despesas_pessoal')
) AS classificacao(nome, grupo)
WHERE LOWER(categoria.nome) = LOWER(classificacao.nome);
