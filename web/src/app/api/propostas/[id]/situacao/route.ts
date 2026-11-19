import { NextResponse } from "next/server";
import { readSession } from "@/lib/auth";
import { withApi } from "@/lib/apiError";
import { situacaoSchema } from "@/models/services/documento/schema";
import { alterarSituacaoDocumento } from "@/models/services/documento/documentoService";
import { responderErroDocumento } from "@/models/services/pdf/proposta/resposta";

export const POST = withApi(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const session = await readSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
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
