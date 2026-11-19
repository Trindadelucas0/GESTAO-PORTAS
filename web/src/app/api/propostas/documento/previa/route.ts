import { NextResponse } from "next/server";
import { exigirAcessoApi } from "@/lib/permissao";
import { prisma } from "@/models/db/prisma";
import { withApi } from "@/lib/apiError";
import { documentoSchema } from "@/models/services/documento/schema";
import { pdfDaPrevia } from "@/models/services/pdf/proposta/gerar";
import { respostaPdf, responderErroDocumento } from "@/models/services/pdf/proposta/resposta";

export const runtime = "nodejs";

type ItemBruto = Record<string, unknown>;

export const POST = withApi(async (req: Request) => {
  const acesso = await exigirAcessoApi("Orçamentos");
  if (acesso instanceof NextResponse) return acesso;
  const session = acesso;

  let bruto: Record<string, unknown> | null;
  try {
    bruto = (await req.json()) as Record<string, unknown> | null;
  } catch {
    return NextResponse.json({ error: "Corpo da requisição não é um JSON válido." }, { status: 400 });
  }
  if (!bruto || typeof bruto !== "object" || Array.isArray(bruto)) {
    return NextResponse.json({ error: "Corpo da prévia inválido." }, { status: 400 });
  }

  const itensPreenchidos = Array.isArray(bruto.itens)
    ? (bruto.itens as ItemBruto[]).filter((item) => item && typeof item.descricao === "string" && item.descricao.trim())
    : [];
  const itens = itensPreenchidos.length
    ? itensPreenchidos
    : [{ descricao: "Inclua os itens da proposta", quantidade: 1, valorUnitario: 0 }];

  const nome = typeof bruto.clienteNome === "string" ? bruto.clienteNome.trim() : "";
  const titulo = typeof bruto.titulo === "string" ? bruto.titulo.trim() : "";
  const propostaId = typeof bruto.propostaId === "string" ? bruto.propostaId : "";

  try {
    const dados = documentoSchema.parse({
      ...bruto,
      titulo: titulo.length >= 3 ? titulo : "Proposta comercial",
      clienteNome: bruto.clienteId || nome ? nome || undefined : "Cliente",
      validadeDias: Number(bruto.validadeDias) > 0 ? bruto.validadeDias : 30,
      corTema: typeof bruto.corTema === "string" && /^#[0-9a-fA-F]{6}$/.test(bruto.corTema) ? bruto.corTema : "#C62828",
      itens: itens.map((item) => ({
        ...item,
        quantidade: Number(item.quantidade) > 0 ? item.quantidade : 1,
        valorUnitario: item.valorUnitario != null && Number(item.valorUnitario) >= 0 ? item.valorUnitario : 0,
      })),
    });

    const existente = propostaId
      ? await prisma.proposta.findUnique({
          where: { id: propostaId },
          select: { numero: true, logoDocumentoUrl: true, user: { select: { name: true } } },
        })
      : null;

    const pdf = await pdfDaPrevia(dados, {
      numero: existente?.numero ?? null,
      responsavel: existente?.user?.name ?? session.name,
      logoUrl: existente?.logoDocumentoUrl || null,
    });
    return respostaPdf(pdf, "previa-proposta.pdf", false);
  } catch (erro) {
    const resposta = responderErroDocumento(erro);
    if (resposta) return resposta;
    throw erro;
  }
});
