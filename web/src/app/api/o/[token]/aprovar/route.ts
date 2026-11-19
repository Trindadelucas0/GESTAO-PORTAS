import { NextResponse } from "next/server";
import { prisma } from "@/models/db/prisma";
import { withApi } from "@/lib/apiError";

export const POST = withApi(async (_: Request, ctx: { params: Promise<{ token: string }> }) => {
  const { token } = await ctx.params;
  const p = await prisma.proposta.findUnique({ where: { shareToken: token } });
  if (!p || !p.shareToken) {
    return NextResponse.json({ error: "Orçamento não encontrado" }, { status: 404 });
  }
  if (p.status === "rascunho") {
    return NextResponse.json({ error: "Orçamento ainda não enviado" }, { status: 404 });
  }
  if (p.status === "aprovada") {
    return NextResponse.json({ error: "Orçamento já aprovado", already: true, status: "aprovada" }, { status: 409 });
  }
  if (p.status === "recusada") {
    return NextResponse.json({ error: "Orçamento foi recusado" }, { status: 409 });
  }
  if (p.status === "expirada" || (p.validoAte && new Date() > p.validoAte)) {
    return NextResponse.json({ error: "Orçamento expirado", estado: "expirado" }, { status: 410 });
  }

  const updated = await prisma.proposta.update({
    where: { id: p.id },
    data: { status: "aprovada" },
  });

  return NextResponse.json({
    ok: true,
    status: updated.status,
    numero: updated.numero,
  });
});
