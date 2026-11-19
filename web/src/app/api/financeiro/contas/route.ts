import { NextResponse } from "next/server";
import { prisma } from "@/models/db/prisma";
import { exigirAcessoApi } from "@/lib/permissao";
import { withApi } from "@/lib/apiError";

export const GET = withApi(async () => {
  const acesso = await exigirAcessoApi("Financeiro");
  if (acesso instanceof NextResponse) return acesso;
  const list = await prisma.contaFinanceira.findMany({ orderBy: { createdAt: "desc" }, take: 200 });
  return NextResponse.json(list);
});
