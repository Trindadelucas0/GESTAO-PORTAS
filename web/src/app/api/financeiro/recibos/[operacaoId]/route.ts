import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { exigirAcessoApi } from "@/lib/permissao";
import { obterRecibo, salvarRecibo } from "@/models/services/recibos";

export const runtime = "nodejs";
export async function GET(_: Request, { params }: { params: Promise<{ operacaoId: string }> }) {
  const acesso = await exigirAcessoApi("Financeiro");
  if (acesso instanceof NextResponse) return acesso;
  const { operacaoId } = await params;
  const item = await obterRecibo(operacaoId);
  return item ? NextResponse.json(item) : NextResponse.json({ error: "Recebimento não encontrado" }, { status: 404 });
}

export async function PATCH(req: Request, { params }: { params: Promise<{ operacaoId: string }> }) {
  const acesso = await exigirAcessoApi("Financeiro");
  if (acesso instanceof NextResponse) return acesso;
  try {
    const { operacaoId } = await params;
    const body = await req.json();
    const recibo = await salvarRecibo(operacaoId, body, body?.finalizar === true);
    return NextResponse.json({ id: recibo.id, numero: recibo.numero, status: recibo.status });
  } catch (erro) {
    return NextResponse.json({ error: erro instanceof ZodError ? erro.issues[0]?.message : erro instanceof Error ? erro.message : "Não foi possível salvar" }, { status: 400 });
  }
}
