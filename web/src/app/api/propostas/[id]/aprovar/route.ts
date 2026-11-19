import { NextResponse } from "next/server";
import { prisma } from "@/models/db/prisma";
import { aprovarProposta } from "@/models/services/aprovarProposta";
import { exigirAcessoApi } from "@/lib/permissao";
import { withApi } from "@/lib/apiError";

export const POST = withApi(async (
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) => {
  const acesso = await exigirAcessoApi("Orçamentos");
  if (acesso instanceof NextResponse) return acesso;
  const { id } = await params;
  const body = (await req.json().catch(() => ({}))) as { gerarOf?: boolean };
  const p = await prisma.proposta.findUnique({ where: { id } });
  if (!p) return Response.json({ error: "Proposta não encontrada" }, { status: 404 });
  if (p.status === "aprovada") {
    return Response.json({ error: "Proposta já aprovada", already: true }, { status: 409 });
  }
  if (!(p.valorFinal > 0)) {
    return Response.json({ error: "Proposta sem valor — recalcule antes" }, { status: 400 });
  }

  const result = await aprovarProposta({
    propostaId: id,
    gerarOf: body.gerarOf !== false,
  });

  return Response.json(result);
});
