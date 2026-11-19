import { NextResponse } from "next/server";
import { readSession } from "@/lib/auth";
import { prisma } from "@/models/db/prisma";
import { buildPropostaPdf } from "@/models/services/pdfProposta";
import { withApi } from "@/lib/apiError";

export const GET = withApi(async (_: Request, ctx: { params: Promise<{ id: string }> }) => {
  const session = await readSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await ctx.params;

  const p = await prisma.proposta.findUnique({
    where: { id },
    include: { cliente: true, user: true },
  });
  if (!p) return NextResponse.json({ error: "Não encontrada" }, { status: 404 });

  const empresa = await prisma.empresaConfig.findUnique({ where: { id: 1 } });
  const dados = (p.dados || {}) as Record<string, unknown>;
  const snap = (p.calcSnapshot || null) as {
    bom?: Array<{ desc: string; quantidade: number; unidade: string; custo?: number }>;
    valorFabricacao?: number;
    valorVenda?: number;
    imposto?: number;
    comissao?: number;
    area?: number;
    motor?: { nome?: string };
    eixo?: { nome?: string };
  } | null;

  const itensRaw = (dados.itens as { nome?: string; qtd?: number; valor?: number; unidade?: string }[]) || [];
  let itens = itensRaw.map((i) => ({
    nome: i.nome || "Item",
    qtd: Number(i.qtd) || 1,
    unidade: i.unidade,
    valor: Number(i.valor) || 0,
  }));

  if (itens.length === 0 && snap?.bom?.length) {
    itens = snap.bom.map((b) => ({
      nome: b.desc,
      qtd: Number(b.quantidade) || 1,
      unidade: b.unidade,
      valor: 0,
    }));
  }

  const logoCliente =
    p.cliente?.logoUrl ||
    (typeof dados.logoCliente === "string" ? dados.logoCliente : "") ||
    "";

  const pdf = await buildPropostaPdf({
    numero: p.numero,
    clienteNome: p.clienteNome || p.cliente?.nome || "",
    clienteTelefone: p.cliente?.telefone || String(dados.telefone || ""),
    clienteCidade: p.cliente?.cidade || String(dados.cidade || ""),
    clienteEmail: p.cliente?.email || "",
    tipo: p.tipo,
    status: p.status,
    valorFinal: p.valorFinal,
    dataEmissao: p.updatedAt,
    empresa: {
      nome: empresa?.nome || "Gestão Portas",
      cnpj: empresa?.cnpj,
      endereco: empresa?.endereco,
      email: empresa?.email,
      telefone: empresa?.telefone,
      whatsapp: empresa?.whatsapp,
      cidadeEstado: empresa?.cidadeEstado,
      logoUrl: empresa?.logoUrl || "",
      prazoEntregaPadrao: empresa?.prazoEntregaPadrao,
      validadePropostaDias: empresa?.validadePropostaDias,
      descontoAVistaPct: empresa?.descontoAVistaPct,
      condicoesPagamento: empresa?.condicoesPagamento,
      formasPagamento: empresa?.formasPagamento,
    },
    logoClienteUrl: logoCliente || undefined,
    itens,
    resumo: snap
      ? {
          valorFabricacao: snap.valorFabricacao,
          valorVenda: snap.valorVenda,
          imposto: snap.imposto,
          comissao: snap.comissao,
          motor: snap.motor?.nome,
          eixo: snap.eixo?.nome,
          area: snap.area,
        }
      : undefined,
    observacoes: String(dados.obs || ""),
    vendedor: p.user?.name,
  });

  return new NextResponse(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="proposta-${p.numero}.pdf"`,
    },
  });
});
