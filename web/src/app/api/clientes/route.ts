import { NextResponse } from "next/server";
import { prisma } from "@/models/db/prisma";
import { exigirAcessoApi } from "@/lib/permissao";
import { withApi } from "@/lib/apiError";

export const GET = withApi(async () => {
  const acesso = await exigirAcessoApi(["Orçamentos", "Cadastros"]);
  if (acesso instanceof NextResponse) return acesso;
  return NextResponse.json(await prisma.cliente.findMany({ orderBy: { createdAt: "desc" } }));
});

export const POST = withApi(async (req: Request) => {
  const acesso = await exigirAcessoApi(["Orçamentos", "Cadastros"]);
  if (acesso instanceof NextResponse) return acesso;
  const session = acesso;
  const body = await req.json();
  const c = await prisma.cliente.create({
    data: {
      nome: String(body.nome || "").trim(),
      telefone: String(body.telefone || ""),
      cidade: String(body.cidade || ""),
      email: String(body.email || ""),
      userId: session.id,
    },
  });
  return NextResponse.json(c);
});
