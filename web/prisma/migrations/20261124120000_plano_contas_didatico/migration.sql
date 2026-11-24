ALTER TABLE "CategoriaFinanceira"
ADD COLUMN "descricaoUso" TEXT NOT NULL DEFAULT '',
ADD COLUMN "impactaResultado" BOOLEAN NOT NULL DEFAULT true;

DO $$
DECLARE
  item RECORD;
  origem_id TEXT;
  destino_id TEXT;
BEGIN
  FOR item IN SELECT * FROM (VALUES
    ('Vendas', 'Recebimento de clientes'),
    ('Marketing', 'Marketing e publicidade'),
    ('Aluguel', 'Aluguel e condomínio')
  ) AS aliases(origem, destino)
  LOOP
    SELECT id INTO origem_id FROM "CategoriaFinanceira" WHERE nome = item.origem AND ativo = true LIMIT 1;
    SELECT id INTO destino_id FROM "CategoriaFinanceira" WHERE nome = item.destino AND ativo = true LIMIT 1;
    IF origem_id IS NOT NULL AND destino_id IS NULL THEN
      UPDATE "CategoriaFinanceira" SET nome = item.destino WHERE id = origem_id;
    ELSIF origem_id IS NOT NULL AND destino_id IS NOT NULL THEN
      UPDATE "ContaFinanceira" SET "categoriaId" = destino_id WHERE "categoriaId" = origem_id;
      UPDATE "CategoriaFinanceira" SET ativo = false WHERE id = origem_id;
    END IF;
  END LOOP;
END $$;

INSERT INTO "CategoriaFinanceira" (id, nome, tipo, "descricaoUso", "impactaResultado", ativo, "createdAt")
SELECT id, nome, tipo, descricao, impacta, true, NOW()
FROM (VALUES
  ('pc-001', 'Recebimento de clientes', 'entrada', 'Valores de vendas, instalações ou serviços recebidos via Pix, cartão ou boleto.', true),
  ('pc-002', 'Transferência entre contas próprias', 'ambos', 'Valores movimentados entre contas da própria empresa. Não representa receita nem despesa.', false),
  ('pc-003', 'Empréstimos e financiamentos', 'entrada', 'Crédito liberado por banco ou outro credor.', true),
  ('pc-004', 'Aporte de sócios', 'entrada', 'Recursos colocados pelos sócios na empresa.', true),
  ('pc-005', 'Rendimentos financeiros', 'entrada', 'Rendimentos creditados em conta ou em aplicações.', true),
  ('pc-006', 'Estornos e reembolsos recebidos', 'entrada', 'Devolução de pagamentos ou ressarcimento recebido.', true),
  ('pc-007', 'Outras entradas', 'entrada', 'Crédito identificado sem conta específica neste plano.', true),
  ('pc-008', 'Fornecedores', 'saida', 'Compra de mercadorias, motores, peças e materiais.', true),
  ('pc-009', 'Tarifas bancárias', 'saida', 'Pacote bancário, tarifas de serviços e taxas cobradas pelo banco.', true),
  ('pc-010', 'Salários e adiantamentos', 'saida', 'Folha e adiantamentos pagos a empregados.', true),
  ('pc-011', 'Encargos e benefícios', 'saida', 'FGTS, INSS da folha, vale-transporte e demais benefícios.', true),
  ('pc-012', 'Pró-labore', 'saida', 'Remuneração paga aos sócios pelo trabalho na empresa.', true),
  ('pc-013', 'Distribuição de lucros', 'saida', 'Lucros efetivamente distribuídos aos sócios.', true),
  ('pc-014', 'Serviços de terceiros', 'saida', 'Mão de obra terceirizada, instalações e serviços de profissionais externos.', true),
  ('pc-015', 'Contabilidade', 'saida', 'Honorários contábeis e serviços contratados do escritório de contabilidade.', true),
  ('pc-016', 'Sistemas e softwares', 'saida', 'Mensalidades de ERP, software de gestão e outras licenças.', true),
  ('pc-017', 'Internet e telefonia', 'saida', 'Planos de internet, celular e telefone fixo.', true),
  ('pc-018', 'Água e energia', 'saida', 'Faturas de água, esgoto e energia elétrica.', true),
  ('pc-019', 'Comissões sobre vendas', 'saida', 'Comissões pagas a vendedores e representantes comerciais.', true),
  ('pc-020', 'Fretes e entregas', 'saida', 'Transportadoras, Correios, motoboys e entregas contratadas.', true),
  ('pc-021', 'Aluguel e condomínio', 'saida', 'Pagamentos do imóvel usado pela empresa.', true),
  ('pc-022', 'Combustível', 'saida', 'Abastecimento de veículos usados nas atividades da empresa.', true),
  ('pc-023', 'Pedágios e estacionamentos', 'saida', 'Tarifas de pedágio e estacionamento em deslocamentos da empresa.', true),
  ('pc-024', 'Embalagens e material de expedição', 'saida', 'Caixas, fitas, etiquetas e materiais consumidos nas entregas.', true),
  ('pc-025', 'Ferramentas e equipamentos', 'saida', 'Compra de ferramentas, máquinas e equipamentos para a operação.', true),
  ('pc-026', 'Uniformes e EPIs', 'saida', 'Uniformes e equipamentos de proteção para a equipe.', true),
  ('pc-027', 'Material de escritório', 'saida', 'Papelaria, impressões e material administrativo.', true),
  ('pc-028', 'Limpeza e conservação', 'saida', 'Materiais de limpeza e serviços de conservação.', true),
  ('pc-029', 'Taxas de cartão e marketplace', 'saida', 'Taxas de adquirentes e plataformas debitadas separadamente.', true),
  ('pc-030', 'Despesas com garantia', 'saida', 'Peças, mão de obra e gastos identificados em atendimentos em garantia.', true),
  ('pc-031', 'Treinamentos e capacitação', 'saida', 'Cursos e capacitações pagos pela empresa.', true),
  ('pc-032', 'Viagens e deslocamentos', 'saida', 'Passagens, hospedagem e transporte em viagens de trabalho.', true),
  ('pc-033', 'Licenças e alvarás', 'saida', 'Taxas de licenciamento, alvarás e registros.', true),
  ('pc-034', 'Rescisões trabalhistas', 'saida', 'Valores pagos em desligamentos de empregados.', true),
  ('pc-035', 'Manutenção e reparos', 'saida', 'Oficina, reparos e manutenção de veículos ou equipamentos.', true),
  ('pc-036', 'Marketing e publicidade', 'saida', 'Anúncios, campanhas e materiais de divulgação.', true),
  ('pc-037', 'Impostos e tributos', 'saida', 'Guias de tributos da operação, como DAS e ISS.', true),
  ('pc-038', 'Seguros', 'saida', 'Prêmios e parcelas de seguro.', true),
  ('pc-039', 'Juros, multas e IOF', 'saida', 'Encargos financeiros cobrados em conta.', true),
  ('pc-040', 'Parcelas de empréstimos', 'saida', 'Parcelas de crédito, financiamento e renegociação.', true),
  ('pc-041', 'Fatura de cartão', 'saida', 'Pagamento da fatura. Confira se as compras já foram registradas para evitar duplicidade.', true),
  ('pc-042', 'Aplicações e capitalização', 'saida', 'Aplicações financeiras e pagamentos de títulos de capitalização.', true),
  ('pc-043', 'Estornos e reembolsos pagos', 'saida', 'Devoluções a clientes e ressarcimentos pagos.', true),
  ('pc-044', 'Outras saídas', 'saida', 'Débito identificado sem conta específica neste plano.', true),
  ('pc-045', 'Alimentação e refeições', 'saida', 'Refeições e lanches com finalidade empresarial confirmada.', true)
) AS catalogo(id, nome, tipo, descricao, impacta)
WHERE NOT EXISTS (SELECT 1 FROM "CategoriaFinanceira" c WHERE LOWER(c.nome) = LOWER(catalogo.nome));

UPDATE "CategoriaFinanceira" AS categoria
SET tipo = catalogo.tipo,
    "descricaoUso" = catalogo.descricao,
    "impactaResultado" = catalogo.impacta,
    ativo = true
FROM (VALUES
  ('Recebimento de clientes', 'entrada', 'Valores de vendas, instalações ou serviços recebidos via Pix, cartão ou boleto.', true),
  ('Transferência entre contas próprias', 'ambos', 'Valores movimentados entre contas da própria empresa. Não representa receita nem despesa.', false),
  ('Fornecedores', 'saida', 'Compra de mercadorias, motores, peças e materiais.', true),
  ('Marketing e publicidade', 'saida', 'Anúncios, campanhas e materiais de divulgação.', true),
  ('Aluguel e condomínio', 'saida', 'Pagamentos do imóvel usado pela empresa.', true)
) AS catalogo(nome, tipo, descricao, impacta)
WHERE LOWER(categoria.nome) = LOWER(catalogo.nome);
