export type PlanoContaPadrao = {
  nome: string;
  tipo: "entrada" | "saida" | "ambos";
  descricaoUso: string;
  impactaResultado: boolean;
};

export const PLANO_CONTAS_PADRAO: PlanoContaPadrao[] = [
  { nome: "Recebimento de clientes", tipo: "entrada", descricaoUso: "Valores de vendas, instalações ou serviços recebidos via Pix, cartão ou boleto.", impactaResultado: true },
  { nome: "Transferência entre contas próprias", tipo: "ambos", descricaoUso: "Valores movimentados entre contas da própria empresa. Não representa receita nem despesa.", impactaResultado: false },
  { nome: "Empréstimos e financiamentos", tipo: "entrada", descricaoUso: "Crédito liberado por banco ou outro credor.", impactaResultado: true },
  { nome: "Aporte de sócios", tipo: "entrada", descricaoUso: "Recursos colocados pelos sócios na empresa.", impactaResultado: true },
  { nome: "Rendimentos financeiros", tipo: "entrada", descricaoUso: "Rendimentos creditados em conta ou em aplicações.", impactaResultado: true },
  { nome: "Estornos e reembolsos recebidos", tipo: "entrada", descricaoUso: "Devolução de pagamentos ou ressarcimento recebido.", impactaResultado: true },
  { nome: "Outras entradas", tipo: "entrada", descricaoUso: "Crédito identificado sem conta específica neste plano.", impactaResultado: true },
  { nome: "Fornecedores", tipo: "saida", descricaoUso: "Compra de mercadorias, motores, peças e materiais.", impactaResultado: true },
  { nome: "Tarifas bancárias", tipo: "saida", descricaoUso: "Pacote bancário, tarifas de serviços e taxas cobradas pelo banco.", impactaResultado: true },
  { nome: "Salários e adiantamentos", tipo: "saida", descricaoUso: "Folha e adiantamentos pagos a empregados.", impactaResultado: true },
  { nome: "Encargos e benefícios", tipo: "saida", descricaoUso: "FGTS, INSS da folha, vale-transporte e demais benefícios.", impactaResultado: true },
  { nome: "Pró-labore", tipo: "saida", descricaoUso: "Remuneração paga aos sócios pelo trabalho na empresa.", impactaResultado: true },
  { nome: "Distribuição de lucros", tipo: "saida", descricaoUso: "Lucros efetivamente distribuídos aos sócios.", impactaResultado: true },
  { nome: "Serviços de terceiros", tipo: "saida", descricaoUso: "Mão de obra terceirizada, instalações e serviços de profissionais externos.", impactaResultado: true },
  { nome: "Contabilidade", tipo: "saida", descricaoUso: "Honorários contábeis e serviços contratados do escritório de contabilidade.", impactaResultado: true },
  { nome: "Sistemas e softwares", tipo: "saida", descricaoUso: "Mensalidades de ERP, software de gestão e outras licenças.", impactaResultado: true },
  { nome: "Internet e telefonia", tipo: "saida", descricaoUso: "Planos de internet, celular e telefone fixo.", impactaResultado: true },
  { nome: "Água e energia", tipo: "saida", descricaoUso: "Faturas de água, esgoto e energia elétrica.", impactaResultado: true },
  { nome: "Comissões sobre vendas", tipo: "saida", descricaoUso: "Comissões pagas a vendedores e representantes comerciais.", impactaResultado: true },
  { nome: "Fretes e entregas", tipo: "saida", descricaoUso: "Transportadoras, Correios, motoboys e entregas contratadas.", impactaResultado: true },
  { nome: "Aluguel e condomínio", tipo: "saida", descricaoUso: "Pagamentos do imóvel usado pela empresa.", impactaResultado: true },
  { nome: "Combustível", tipo: "saida", descricaoUso: "Abastecimento de veículos usados nas atividades da empresa.", impactaResultado: true },
  { nome: "Pedágios e estacionamentos", tipo: "saida", descricaoUso: "Tarifas de pedágio e estacionamento em deslocamentos da empresa.", impactaResultado: true },
  { nome: "Embalagens e material de expedição", tipo: "saida", descricaoUso: "Caixas, fitas, etiquetas e materiais consumidos nas entregas.", impactaResultado: true },
  { nome: "Ferramentas e equipamentos", tipo: "saida", descricaoUso: "Compra de ferramentas, máquinas e equipamentos para a operação.", impactaResultado: true },
  { nome: "Uniformes e EPIs", tipo: "saida", descricaoUso: "Uniformes e equipamentos de proteção para a equipe.", impactaResultado: true },
  { nome: "Material de escritório", tipo: "saida", descricaoUso: "Papelaria, impressões e material administrativo.", impactaResultado: true },
  { nome: "Limpeza e conservação", tipo: "saida", descricaoUso: "Materiais de limpeza e serviços de conservação.", impactaResultado: true },
  { nome: "Taxas de cartão e marketplace", tipo: "saida", descricaoUso: "Taxas de adquirentes e plataformas debitadas separadamente.", impactaResultado: true },
  { nome: "Despesas com garantia", tipo: "saida", descricaoUso: "Peças, mão de obra e gastos identificados em atendimentos em garantia.", impactaResultado: true },
  { nome: "Treinamentos e capacitação", tipo: "saida", descricaoUso: "Cursos e capacitações pagos pela empresa.", impactaResultado: true },
  { nome: "Viagens e deslocamentos", tipo: "saida", descricaoUso: "Passagens, hospedagem e transporte em viagens de trabalho.", impactaResultado: true },
  { nome: "Licenças e alvarás", tipo: "saida", descricaoUso: "Taxas de licenciamento, alvarás e registros.", impactaResultado: true },
  { nome: "Rescisões trabalhistas", tipo: "saida", descricaoUso: "Valores pagos em desligamentos de empregados.", impactaResultado: true },
  { nome: "Manutenção e reparos", tipo: "saida", descricaoUso: "Oficina, reparos e manutenção de veículos ou equipamentos.", impactaResultado: true },
  { nome: "Marketing e publicidade", tipo: "saida", descricaoUso: "Anúncios, campanhas e materiais de divulgação.", impactaResultado: true },
  { nome: "Impostos e tributos", tipo: "saida", descricaoUso: "Guias de tributos da operação, como DAS e ISS.", impactaResultado: true },
  { nome: "Seguros", tipo: "saida", descricaoUso: "Prêmios e parcelas de seguro.", impactaResultado: true },
  { nome: "Juros, multas e IOF", tipo: "saida", descricaoUso: "Encargos financeiros cobrados em conta.", impactaResultado: true },
  { nome: "Parcelas de empréstimos", tipo: "saida", descricaoUso: "Parcelas de crédito, financiamento e renegociação.", impactaResultado: true },
  { nome: "Fatura de cartão", tipo: "saida", descricaoUso: "Pagamento da fatura. Confira se as compras já foram registradas para evitar duplicidade.", impactaResultado: true },
  { nome: "Aplicações e capitalização", tipo: "saida", descricaoUso: "Aplicações financeiras e pagamentos de títulos de capitalização.", impactaResultado: true },
  { nome: "Estornos e reembolsos pagos", tipo: "saida", descricaoUso: "Devoluções a clientes e ressarcimentos pagos.", impactaResultado: true },
  { nome: "Outras saídas", tipo: "saida", descricaoUso: "Débito identificado sem conta específica neste plano.", impactaResultado: true },
  { nome: "Alimentação e refeições", tipo: "saida", descricaoUso: "Refeições e lanches com finalidade empresarial confirmada.", impactaResultado: true },
];

export function tipoPlanoContaLabel(tipo: string) {
  if (tipo === "entrada") return "Entrada";
  if (tipo === "saida") return "Saída";
  return "Entrada e saída";
}
