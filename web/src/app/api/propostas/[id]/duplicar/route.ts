import { NextResponse } from "next/server";
import { readSession } from "@/lib/auth";
import { withApi } from "@/lib/apiError";
import { duplicarDocumento } from "@/models/services/documento/documentoService";
import { responderErroDocumento } from "@/models/services/pdf/proposta/resposta";

export const POST = withApi(async (_req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const session = await readSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await ctx.params;
  try {
    const copia = await duplicarDocumento(id, session.id);
    return NextResponse.json(copia);
  } catch (erro) {
    const resposta = responderErroDocumento(erro);
    if (resposta) return resposta;
    throw erro;
  }
});
