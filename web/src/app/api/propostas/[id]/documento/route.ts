import { NextResponse } from "next/server";
import { readSession } from "@/lib/auth";
import { withApi } from "@/lib/apiError";
import { documentoSchema } from "@/models/services/documento/schema";
import { obterDocumento, salvarDocumento } from "@/models/services/documento/documentoService";
import { responderErroDocumento } from "@/models/services/pdf/proposta/resposta";

export const GET = withApi(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const session = await readSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await ctx.params;
  const sugerir = new URL(req.url).searchParams.get("sugerir") === "1";
  try {
    return NextResponse.json(await obterDocumento(id, sugerir));
  } catch (erro) {
    const resposta = responderErroDocumento(erro);
    if (resposta) return resposta;
    throw erro;
  }
});

export const PUT = withApi(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const session = await readSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await ctx.params;
  try {
    const dados = documentoSchema.parse(await req.json());
    return NextResponse.json(await salvarDocumento(id, dados));
  } catch (erro) {
    const resposta = responderErroDocumento(erro);
    if (resposta) return resposta;
    throw erro;
  }
});
