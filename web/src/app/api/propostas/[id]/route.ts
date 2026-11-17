import { NextResponse } from "next/server";
import { prisma } from "@/models/db/prisma";
import { readSession } from "@/lib/auth";
import { withApi } from "@/lib/apiError";

export const GET = withApi(async (
  _req: Request,
  ctx: { params: Promise<{ id: string }> }
) => {
  const session = await readSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await ctx.params;
  const p = await prisma.proposta.findUnique({ where: { id } });
  if (!p) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(p);
});

export const PATCH = withApi(async (
  req: Request,
  ctx: { params: Promise<{ id: string }> }
) => {
  const session = await readSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await ctx.params;
  const body = await req.json();
  const current = await prisma.proposta.findUnique({ where: { id } });
  if (!current) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const dados =
    body.dadosPatch
      ? { ...(current.dados as object), ...body.dadosPatch }
      : body.dados ?? current.dados;

  const updated = await prisma.proposta.update({
    where: { id },
    data: {
      dados,
      status: body.status ?? current.status,
      clienteNome: body.clienteNome ?? current.clienteNome,
      valorFinal: body.valorFinal ?? current.valorFinal,
      calcSnapshot: body.calcSnapshot ?? current.calcSnapshot ?? undefined,
    },
  });
  return NextResponse.json(updated);
});
