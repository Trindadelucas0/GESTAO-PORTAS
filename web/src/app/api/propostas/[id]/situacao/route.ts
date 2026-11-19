import { NextResponse } from "next/server";
import { exigirAcessoApi } from "@/lib/permissao";
import { withApi } from "@/lib/apiError";
import { situacaoSchema } from "@/models/services/documento/schema";
import { alterarSituacaoDocumento } from "@/models/services/documento/documentoService";
import { responderErroDocumento } from "@/models/services/pdf/proposta/resposta";

export const POST = withApi(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const acesso = await exigirAcessoApi("Orçamentos");
  if (acesso instanceof NextResponse) return acesso;
  const { id } = await ctx.params;
  try {
    const corpo = situacaoSchema.parse(await req.json());
    return NextResponse.json(await alterarSituacaoDocumento(id, corpo.situacao, corpo.motivo));
  } catch (erro) {
    const resposta = responderErroDocumento(erro);
    if (resposta) return resposta;
    throw erro;
  }
});
