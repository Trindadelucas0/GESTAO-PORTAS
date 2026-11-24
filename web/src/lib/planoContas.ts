import type { DreGrupo } from "@/lib/dre";

export type PlanoContaPadrao = {
  nome: string;
  tipo: "entrada" | "saida" | "ambos";
  descricaoUso: string;
  impactaResultado: boolean;
  grupoDre: DreGrupo | null;
};

export const PLANO_CONTAS_PADRAO: PlanoContaPadrao[] = [
  { nome: "Recebimento de clientes", tipo: "entrada", descricaoUso: "Valores de vendas, instalações ou serviços recebidos via Pix, cartão ou boleto.", impactaResultado: true, grupoDre: "receita_bruta" },
  { nome: "Transferência entre contas próprias", tipo: "ambos", descricaoUso: "Valores movimentados entre contas da própria empresa. Não representa receita nem despesa.", impactaResultado: false, grupoDre: "fora_dre" },
  { nome: "Empréstimos e financiamentos", tipo: "entrada", descricaoUso: "Crédito liberado por banco ou outro credor.", impactaResultado: true, grupoDre: "fora_dre" },
  { nome: "Aporte de sócios", tipo: "entrada", descricaoUso: "Recursos colocados pelos sócios na empresa.", impactaResultado: true, grupoDre: "fora_dre" },
  { nome: "Rendimentos financeiros", tipo: "entrada", descricaoUso: "Rendimentos creditados em conta ou em aplicações.", impactaResultado: true, grupoDre: "outras_receitas_operacionais" },
  { nome: "Estornos e reembolsos recebidos", tipo: "entrada", descricaoUso: "Devolução de pagamentos ou ressarcimento recebido.", impactaResultado: true, grupoDre: "outras_receitas_operacionais" },
  { nome: "Outras entradas", tipo: "entrada", descricaoUso: "Crédito identificado sem conta específica neste plano.", impactaResultado: true, grupoDre: null },
  { nome: "Fornecedores", tipo: "saida", descricaoUso: "Compra de mercadorias, motores, peças e materiais.", impactaResultado: true, grupoDre: "cmv" },
  { nome: "Tarifas bancárias", tipo: "saida", descricaoUso: "Pacote bancário, tarifas de serviços e taxas cobradas pelo banco.", impactaResultado: true, grupoDre: "despesas_financeiras" },
  { nome: "Salários e adiantamentos", tipo: "saida", descricaoUso: "Folha e adiantamentos pagos a empregados.", impactaResultado: true, grupoDre: "despesas_pessoal" },
  { nome: "Encargos e benefícios", tipo: "saida", descricaoUso: "FGTS, INSS da folha, vale-transporte e demais benefícios.", impactaResultado: true, grupoDre: "despesas_pessoal" },
  { nome: "Pró-labore", tipo: "saida", descricaoUso: "Remuneração paga aos sócios pelo trabalho na empresa.", impactaResultado: true, grupoDre: "despesas_pessoal" },
  { nome: "Distribuição de lucros", tipo: "saida", descricaoUso: "Lucros efetivamente distribuídos aos sócios.", impactaResultado: true, grupoDre: "fora_dre" },
  { nome: "Serviços de terceiros", tipo: "saida", descricaoUso: "Mão de obra terceirizada, instalações e serviços de profissionais externos.", impactaResultado: true, grupoDre: "despesas_administrativas" },
  { nome: "Contabilidade", tipo: "saida", descricaoUso: "Honorários contábeis e serviços contratados do escritório de contabilidade.", impactaResultado: true, grupoDre: "despesas_administrativas" },
  { nome: "Sistemas e softwares", tipo: "saida", descricaoUso: "Mensalidades de ERP, software de gestão e outras licenças.", impactaResultado: true, grupoDre: "despesas_administrativas" },
  { nome: "Internet e telefonia", tipo: "saida", descricaoUso: "Planos de internet, celular e telefone fixo.", impactaResultado: true, grupoDre: "despesas_administrativas" },
  { nome: "Água e energia", tipo: "saida", descricaoUso: "Faturas de água, esgoto e energia elétrica.", impactaResultado: true, grupoDre: "despesas_administrativas" },
  { nome: "Comissões sobre vendas", tipo: "saida", descricaoUso: "Comissões pagas a vendedores e representantes comerciais.", impactaResultado: true, grupoDre: "despesas_vendas" },
  { nome: "Fretes e entregas", tipo: "saida", descricaoUso: "Transportadoras, Correios, motoboys e entregas contratadas.", impactaResultado: true, grupoDre: "despesas_vendas" },
  { nome: "Aluguel e condomínio", tipo: "saida", descricaoUso: "Pagamentos do imóvel usado pela empresa.", impactaResultado: true, grupoDre: "despesas_administrativas" },
  { nome: "Combustível", tipo: "saida", descricaoUso: "Abastecimento de veículos usados nas atividades da empresa.", impactaResultado: true, grupoDre: null },
  { nome: "Pedágios e estacionamentos", tipo: "saida", descricaoUso: "Tarifas de pedágio e estacionamento em deslocamentos da empresa.", impactaResultado: true, grupoDre: null },
  { nome: "Embalagens e material de expedição", tipo: "saida", descricaoUso: "Caixas, fitas, etiquetas e materiais consumidos nas entregas.", impactaResultado: true, grupoDre: "cmv" },
  { nome: "Ferramentas e equipamentos", tipo: "saida", descricaoUso: "Compra de ferramentas, máquinas e equipamentos para a operação.", impactaResultado: true, grupoDre: null },
  { nome: "Uniformes e EPIs", tipo: "saida", descricaoUso: "Uniformes e equipamentos de proteção para a equipe.", impactaResultado: true, grupoDre: "despesas_pessoal" },
  { nome: "Material de escritório", tipo: "saida", descricaoUso: "Papelaria, impressões e material administrativo.", impactaResultado: true, grupoDre: "despesas_administrativas" },
  { nome: "Limpeza e conservação", tipo: "saida", descricaoUso: "Materiais de limpeza e serviços de conservação.", impactaResultado: true, grupoDre: "despesas_administrativas" },
  { nome: "Taxas de cartão e marketplace", tipo: "saida", descricaoUso: "Taxas de adquirentes e plataformas debitadas separadamente.", impactaResultado: true, grupoDre: "despesas_vendas" },
  { nome: "Despesas com garantia", tipo: "saida", descricaoUso: "Peças, mão de obra e gastos identificados em atendimentos em garantia.", impactaResultado: true, grupoDre: "despesas_vendas" },
  { nome: "Treinamentos e capacitação", tipo: "saida", descricaoUso: "Cursos e capacitações pagos pela empresa.", impactaResultado: true, grupoDre: "despesas_pessoal" },
  { nome: "Viagens e deslocamentos", tipo: "saida", descricaoUso: "Passagens, hospedagem e transporte em viagens de trabalho.", impactaResultado: true, grupoDre: null },
  { nome: "Licenças e alvarás", tipo: "saida", descricaoUso: "Taxas de licenciamento, alvarás e registros.", impactaResultado: true, grupoDre: "despesas_administrativas" },
  { nome: "Rescisões trabalhistas", tipo: "saida", descricaoUso: "Valores pagos em desligamentos de empregados.", impactaResultado: true, grupoDre: "despesas_pessoal" },
  { nome: "Manutenção e reparos", tipo: "saida", descricaoUso: "Oficina, reparos e manutenção de veículos ou equipamentos.", impactaResultado: true, grupoDre: "despesas_administrativas" },
  { nome: "Marketing e publicidade", tipo: "saida", descricaoUso: "Anúncios, campanhas e materiais de divulgação.", impactaResultado: true, grupoDre: "despesas_vendas" },
  { nome: "Impostos e tributos", tipo: "saida", descricaoUso: "Guias de tributos da operação, como DAS e ISS.", impactaResultado: true, grupoDre: "deducoes_receita" },
  { nome: "Seguros", tipo: "saida", descricaoUso: "Prêmios e parcelas de seguro.", impactaResultado: true, grupoDre: "despesas_administrativas" },
  { nome: "Juros, multas e IOF", tipo: "saida", descricaoUso: "Encargos financeiros cobrados em conta.", impactaResultado: true, grupoDre: "despesas_financeiras" },
  { nome: "Parcelas de empréstimos", tipo: "saida", descricaoUso: "Parcelas de crédito, financiamento e renegociação.", impactaResultado: true, grupoDre: "fora_dre" },
  { nome: "Fatura de cartão", tipo: "saida", descricaoUso: "Pagamento da fatura. Confira se as compras já foram registradas para evitar duplicidade.", impactaResultado: true, grupoDre: "fora_dre" },
  { nome: "Aplicações e capitalização", tipo: "saida", descricaoUso: "Aplicações financeiras e pagamentos de títulos de capitalização.", impactaResultado: true, grupoDre: "fora_dre" },
  { nome: "Estornos e reembolsos pagos", tipo: "saida", descricaoUso: "Devoluções a clientes e ressarcimentos pagos.", impactaResultado: true, grupoDre: "deducoes_receita" },
  { nome: "Outras saídas", tipo: "saida", descricaoUso: "Débito identificado sem conta específica neste plano.", impactaResultado: true, grupoDre: null },
  { nome: "Alimentação e refeições", tipo: "saida", descricaoUso: "Refeições e lanches com finalidade empresarial confirmada.", impactaResultado: true, grupoDre: "despesas_pessoal" },
];

export function tipoPlanoContaLabel(tipo: string) {
  if (tipo === "entrada") return "Entrada";
  if (tipo === "saida") return "Saída";
  return "Entrada e saída";
}
