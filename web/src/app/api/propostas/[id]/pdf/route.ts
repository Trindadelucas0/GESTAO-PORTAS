import { NextResponse } from "next/server";
import { exigirAcessoApi } from "@/lib/permissao";
import { pdfDaProposta } from "@/models/services/pdf/proposta/gerar";
import { numeroProposta } from "@/models/services/documento/formato";
import { respostaPdf, responderErroDocumento } from "@/models/services/pdf/proposta/resposta";
import { withApi } from "@/lib/apiError";

export const runtime = "nodejs";

export const GET = withApi(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const acesso = await exigirAcessoApi("Orçamentos");
  if (acesso instanceof NextResponse) return acesso;
  const { id } = await ctx.params;
  const download = new URL(req.url).searchParams.get("download") === "1";
  try {
    const { pdf, numero } = await pdfDaProposta(id);
    return respostaPdf(pdf, `proposta-${numeroProposta(numero)}.pdf`, download);
  } catch (erro) {
    const resposta = responderErroDocumento(erro);
    if (resposta) return resposta;
    throw erro;
  }
});
