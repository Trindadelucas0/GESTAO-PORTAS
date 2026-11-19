import { NextResponse } from "next/server";
import { exigirAcessoApi } from "@/lib/permissao";
import { withApi } from "@/lib/apiError";
import { duplicarDocumento } from "@/models/services/documento/documentoService";
import { responderErroDocumento } from "@/models/services/pdf/proposta/resposta";

export const POST = withApi(async (_req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const acesso = await exigirAcessoApi("Orçamentos");
  if (acesso instanceof NextResponse) return acesso;
  const session = acesso;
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
