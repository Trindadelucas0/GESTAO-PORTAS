import { NextResponse } from "next/server";
import { exigirAcessoApi } from "@/lib/permissao";
import { pdfRecibo } from "@/models/services/pdf/recibo";
import { obterRecibo } from "@/models/services/recibos";
import { respostaPdf } from "@/models/services/pdf/proposta/resposta";

export const runtime = "nodejs";
export async function GET(req: Request, { params }: { params: Promise<{ operacaoId: string }> }) {
  const acesso = await exigirAcessoApi("Financeiro");
  if (acesso instanceof NextResponse) return acesso;
  const { operacaoId } = await params;
  const item = await obterRecibo(operacaoId);
  if (!item?.recibo || item.recibo.status === "rascunho" || !item.dados) return NextResponse.json({ error: "Recibo não finalizado" }, { status: 404 });
  const pdf = await pdfRecibo(item.dados, false, item.recibo.status === "cancelado");
  return respostaPdf(pdf, `recibo-${item.recibo.numero}.pdf`, new URL(req.url).searchParams.has("download"));
}
