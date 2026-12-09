import { prisma } from "@/models/db/prisma";
import { PRODUCT_NAME } from "@/lib/branding";

export type PublicOrcamentoItem = {
  nome: string;
  qtd: number;
  valorUnitario: number;
  total: number;
};

export type PublicOrcamentoPayload = {
  estado: "ativo" | "expirado" | "aprovada" | "recusada" | "indisponivel";
  numero: number;
  tipo: string;
  status: string;
  clienteNome: string;
  valorFinal: number;
  enviadoEm: string | null;
  validoAte: string | null;
  validadeDias: number;
  observacoes: string;
  itens: PublicOrcamentoItem[];
  empresa: {
    nome: string;
    cnpj: string;
    email: string;
    telefone: string;
    whatsapp: string;
    logoUrl: string;
    prazoEntregaPadrao: string;
    formasPagamento: unknown;
    condicoesPagamento: unknown;
  };
};

function buildItens(
  dados: Record<string, unknown>,
  valorFinal: number
): PublicOrcamentoItem[] {
  const itensRaw = (dados.itens as { nome?: string; qtd?: number; valor?: number; desconto?: number }[]) || [];
  if (itensRaw.length > 0) {
    return itensRaw.map((i) => {
      const qtd = Number(i.qtd) || 1;
      const valorUnitario = Number(i.valor) || 0;
      const desconto = Number(i.desconto) || 0;
      const total = Math.max(0, qtd * valorUnitario - desconto);
      return {
        nome: i.nome || "Item",
        qtd,
        valorUnitario,
        total,
      };
    });
  }
  return [
    {
      nome: "Orçamento consolidado",
      qtd: 1,
      valorUnitario: valorFinal,
      total: valorFinal,
    },
  ];
}

export async function loadPublicOrcamento(token: string): Promise<{
  statusCode: number;
  body: PublicOrcamentoPayload | { error: string; estado?: string };
}> {
  const p = await prisma.proposta.findUnique({ where: { shareToken: token } });
  if (!p || !p.shareToken) {
    return { statusCode: 404, body: { error: "Orçamento não encontrado", estado: "indisponivel" } };
  }

  if (p.status === "rascunho") {
    return { statusCode: 404, body: { error: "Orçamento ainda não enviado", estado: "indisponivel" } };
  }

  const empresa = await prisma.empresaConfig.findUnique({ where: { id: 1 } });
  const dados = (p.dados || {}) as Record<string, unknown>;
  const validadeDias = Math.max(1, Number(empresa?.validadePropostaDias) || 30);
  const agora = new Date();
  const expirado = p.status === "expirada" || (p.validoAte ? agora > p.validoAte : false);

  let estado: PublicOrcamentoPayload["estado"] = "ativo";
  if (p.status === "aprovada") estado = "aprovada";
  else if (p.status === "recusada") estado = "recusada";
  else if (expirado) estado = "expirado";

  const payload: PublicOrcamentoPayload = {
    estado,
    numero: p.numero,
    tipo: p.tipo,
    status: p.status,
    clienteNome: p.clienteNome,
    valorFinal: p.valorFinal,
    enviadoEm: p.enviadoEm?.toISOString() ?? null,
    validoAte: p.validoAte?.toISOString() ?? null,
    validadeDias,
    observacoes: String(dados.obs || ""),
    itens: buildItens(dados, p.valorFinal),
    empresa: {
      nome: empresa?.nome || PRODUCT_NAME,
      cnpj: empresa?.cnpj || "",
      email: empresa?.email || "",
      telefone: empresa?.telefone || "",
      whatsapp: empresa?.whatsapp || "",
      logoUrl: empresa?.logoUrl || "",
      prazoEntregaPadrao: empresa?.prazoEntregaPadrao || "",
      formasPagamento: empresa?.formasPagamento ?? [],
      condicoesPagamento: empresa?.condicoesPagamento ?? [],
    },
  };

  if (estado === "expirado") {
    return { statusCode: 410, body: payload };
  }

  return { statusCode: 200, body: payload };
}
