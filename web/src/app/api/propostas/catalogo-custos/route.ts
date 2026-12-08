import { NextResponse } from "next/server";
import { prisma } from "@/models/db/prisma";
import { exigirAcessoApi } from "@/lib/permissao";
import { withApi } from "@/lib/apiError";

export const GET = withApi(async () => {
  const acesso = await exigirAcessoApi("Orçamentos");
  if (acesso instanceof NextResponse) return acesso;
  const materiais = await prisma.material.findMany({
    orderBy: { nome: "asc" },
    select: { id: true, nome: true, unidade: true, custo: true },
  });
  return NextResponse.json(materiais);
});
