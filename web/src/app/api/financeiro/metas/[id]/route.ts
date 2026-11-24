import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/models/db/prisma";
import { exigirAcessoApi } from "@/lib/permissao";
import { withApi } from "@/lib/apiError";

const idSchema = z.string().trim().min(1).max(100);

export const DELETE = withApi(async (_req: Request, context: { params: Promise<{ id: string }> }) => {
  const acesso = await exigirAcessoApi("Financeiro");
  if (acesso instanceof NextResponse) return acesso;

  const parsed = idSchema.safeParse((await context.params).id);
  if (!parsed.success) {
    return NextResponse.json({ error: "Identificador inválido." }, { status: 400 });
  }
  const result = await prisma.metaFinanceira.deleteMany({ where: { id: parsed.data } });
  if (result.count === 0) {
    return NextResponse.json({ error: "Meta não encontrada." }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
});
