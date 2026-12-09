import { NextResponse } from "next/server";
import { exigirAcessoApi } from "@/lib/permissao";
import { pdfRecibo } from "@/models/services/pdf/recibo";
import { obterRecibo, reciboEdicao } from "@/models/services/recibos";
import { respostaPdf } from "@/models/services/pdf/proposta/resposta";

export const runtime = "nodejs";
export async function POST(req: Request, { params }: { params: Promise<{ operacaoId: string }> }) {
  const acesso = await exigirAcessoApi("Financeiro");
  if (acesso instanceof NextResponse) return acesso;
  const { operacaoId } = await params;
  const item = await obterRecibo(operacaoId);
  if (!item?.origem || !item.dados || (item.recibo && item.recibo.status !== "rascunho")) return NextResponse.json({ error: "Prévia indisponível" }, { status: 404 });
  const raw = await req.json().catch(() => null);
  const parsed = reciboEdicao.safeParse(raw);
  if (!parsed.success) return NextResponse.json({ error: "Dados da prévia inválidos" }, { status: 400 });
  const pdf = await pdfRecibo({ ...item.dados, ...parsed.data }, true);
  return respostaPdf(pdf, "previa-recibo.pdf", false);
}
