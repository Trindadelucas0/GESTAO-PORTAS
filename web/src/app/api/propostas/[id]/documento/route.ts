import { NextResponse } from "next/server";
import { z } from "zod";
import { exigirAcessoApi } from "@/lib/permissao";
import { withApi } from "@/lib/apiError";
import { documentoSchema } from "@/models/services/documento/schema";
import { obterDocumento, salvarDescontoDocumento, salvarDocumento } from "@/models/services/documento/documentoService";
import { responderErroDocumento } from "@/models/services/pdf/proposta/resposta";

export const GET = withApi(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const acesso = await exigirAcessoApi("Orçamentos");
  if (acesso instanceof NextResponse) return acesso;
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
  const acesso = await exigirAcessoApi("Orçamentos");
  if (acesso instanceof NextResponse) return acesso;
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

const descontoSchema = z.object({
  descontoTipo: z.enum(["PERCENTUAL", "FIXO"]).nullable(),
  descontoValor: z.number().finite().min(0).max(1_000_000_000),
});

export const PATCH = withApi(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const acesso = await exigirAcessoApi("Orçamentos");
  if (acesso instanceof NextResponse) return acesso;
  const { id } = await ctx.params;
  try {
    const dados = descontoSchema.parse(await req.json());
    return NextResponse.json(await salvarDescontoDocumento(id, dados.descontoTipo, dados.descontoValor));
  } catch (erro) {
    const resposta = responderErroDocumento(erro);
    if (resposta) return resposta;
    throw erro;
  }
});
