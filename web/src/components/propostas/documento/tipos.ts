import { calcularTotaisDocumento } from "../../../models/services/documento/totais";

export type ItemFormulario = {
  descricao?: string;
  detalhe?: string;
  unidade?: string;
  quantidade?: number | null;
  valorUnitario?: number | null;
  custoUnitario?: number | null;
  materialId?: string | null;
};

export type ValoresProposta = {
  modoCliente: "cadastro" | "avulso";
  clienteId?: string;
  clienteNome?: string;
  clienteDocumento?: string;
  clienteEmail?: string;
  clienteTelefone?: string;
  clienteEndereco?: string;
  titulo?: string;
  introducao?: string;
  escopo?: string;
  itens?: ItemFormulario[];
  descontoTipo?: "FIXO" | "PERCENTUAL" | null;
  descontoValor?: number | null;
  condicoesPagamento?: string;
  prazoExecucao?: string;
  validadeDias?: number | null;
  observacoes?: string;
  corTema?: string;
};

export type DocumentoApi = {
  id: string;
  numero: number;
  tipo: string;
  status: string;
  valorFinal: number;
  custoParaLucro: number | null;
  pendenciasCusto: string[];
  impostoEstimadoPct: number;
  comissaoEstimadoPct: number;
  editavel: boolean;
  sugerido: boolean;
  motivoRecusa: string;
  responsavel: string | null;
  corTema: string;
  titulo: string;
  introducao: string;
  escopo: string;
  condicoesPagamento: string;
  prazoExecucao: string;
  observacoes: string;
  validadeDias: number;
  descontoTipo: "FIXO" | "PERCENTUAL" | null;
  descontoValor: number;
  subtotal: number;
  desconto: number;
  total: number;
  clienteId: string | null;
  clienteNome: string;
  clienteDocumento: string;
  clienteEmail: string;
  clienteTelefone: string;
  clienteEndereco: string;
  logoUrl: string;
  itens: Array<{
    descricao: string;
    detalhe: string | null;
    unidade: string;
    quantidade: number;
    valorUnitario: number;
    custoUnitario: number | null;
    materialId: string | null;
  }>;
};

export function corpoDaProposta(valores: ValoresProposta, propostaId: string, logoVersao = 0) {
  const avulso = valores.modoCliente === "avulso";
  return {
    propostaId,
    logoVersao,
    clienteId: avulso ? null : valores.clienteId || null,
    clienteNome: valores.clienteNome?.trim() || "",
    clienteDocumento: valores.clienteDocumento?.trim() || "",
    clienteEmail: valores.clienteEmail?.trim() || "",
    clienteTelefone: valores.clienteTelefone?.trim() || "",
    clienteEndereco: valores.clienteEndereco?.trim() || "",
    titulo: valores.titulo?.trim() ?? "",
    introducao: valores.introducao?.trim() || "",
    escopo: valores.escopo?.trim() || "",
    condicoesPagamento: valores.condicoesPagamento?.trim() || "",
    prazoExecucao: valores.prazoExecucao?.trim() || "",
    observacoes: valores.observacoes?.trim() || "",
    validadeDias: valores.validadeDias ?? 30,
    descontoTipo: valores.descontoTipo || null,
    descontoValor: valores.descontoTipo ? (valores.descontoValor ?? 0) : 0,
    corTema: valores.corTema ?? "#C62828",
    itens: itensParaDocumento(valores.itens),
  };
}

function itensParaDocumento(itens: ItemFormulario[] = []) {
  return itens
    .filter((item) => item?.descricao?.trim())
    .map((item) => ({
      descricao: item.descricao!.trim(),
      detalhe: item.detalhe?.trim() || "",
      unidade: item.unidade?.trim() || "un",
      quantidade: item.quantidade ?? 1,
      valorUnitario: item.valorUnitario ?? 0,
      custoUnitario: item.custoUnitario ?? null,
      materialId: item.materialId ?? null,
    }));
}

export function valoresDaApi(doc: DocumentoApi): ValoresProposta {
  return {
    modoCliente: doc.clienteId ? "cadastro" : "avulso",
    clienteId: doc.clienteId ?? undefined,
    clienteNome: doc.clienteNome,
    clienteDocumento: doc.clienteDocumento,
    clienteEmail: doc.clienteEmail,
    clienteTelefone: doc.clienteTelefone,
    clienteEndereco: doc.clienteEndereco,
    titulo: doc.titulo,
    introducao: doc.introducao,
    escopo: doc.escopo,
    itens: doc.itens.map((item) => ({
      descricao: item.descricao,
      detalhe: item.detalhe ?? undefined,
      unidade: item.unidade,
      quantidade: item.quantidade,
      valorUnitario: item.valorUnitario,
      custoUnitario: item.custoUnitario ?? null,
      materialId: item.materialId ?? null,
    })),
    descontoTipo: doc.descontoTipo,
    descontoValor: doc.descontoValor,
    condicoesPagamento: doc.condicoesPagamento,
    prazoExecucao: doc.prazoExecucao,
    validadeDias: doc.validadeDias,
    observacoes: doc.observacoes,
    corTema: doc.corTema,
  };
}

export function totaisDoFormulario(valores: ValoresProposta | undefined) {
  return calcularTotaisDocumento(
    itensParaDocumento(valores?.itens),
    valores?.descontoTipo,
    valores?.descontoValor,
  );
}

export const STATUS_LABEL: Record<string, string> = {
  rascunho: "Rascunho",
  pronta: "Pronta",
  enviado: "Enviada",
  aprovada: "Aprovada",
  recusada: "Recusada",
  expirada: "Expirada",
};
