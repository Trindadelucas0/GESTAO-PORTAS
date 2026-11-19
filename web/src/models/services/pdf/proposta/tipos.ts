export type EmpresaPdf = {
  nome: string;
  razaoSocial: string;
  cnpj: string | null;
  telefone: string | null;
  email: string | null;
  endereco: string | null;
  municipio: string | null;
  /** Data URI (PNG ou JPEG). */
  logo: string | null;
};

export type ItemPdf = {
  posicao: number;
  descricao: string;
  detalhe: string | null;
  unidade: string;
  quantidade: number;
  valorUnitario: number;
  total: number;
};

export type DadosPdfProposta = {
  numero: number | null;
  previa: boolean;
  corTema: string;
  titulo: string;
  introducao: string | null;
  escopo: string | null;
  condicoesPagamento: string | null;
  prazoExecucao: string | null;
  observacoes: string | null;
  dataEmissao: Date;
  validadeDias: number;
  validaAte: Date;
  responsavel: string | null;
  cliente: {
    nome: string;
    documento: string | null;
    email: string | null;
    telefone: string | null;
    endereco: string | null;
  };
  itens: ItemPdf[];
  subtotal: number;
  descontoRotulo: string | null;
  desconto: number;
  total: number;
  empresa: EmpresaPdf;
};
