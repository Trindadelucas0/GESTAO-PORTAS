import { NextResponse } from "next/server";
import { prisma } from "@/models/db/prisma";
import { exigirAcessoApi } from "@/lib/permissao";
import { withApi } from "@/lib/apiError";
import { custosPadrao, type RegraCalculoJson } from "@/models/calc/mergeRegraCalculo";

export const GET = withApi(async (
  _req: Request,
  ctx: { params: Promise<{ id: string }> }
) => {
  const acesso = await exigirAcessoApi("Orçamentos");
  if (acesso instanceof NextResponse) return acesso;
  const { id } = await ctx.params;
  const [p, empresa] = await Promise.all([
    prisma.proposta.findUnique({ where: { id } }),
    prisma.empresaConfig.findUnique({ where: { id: 1 }, select: { regraCalculo: true } }),
  ]);
  if (!p) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const regra = empresa?.regraCalculo as RegraCalculoJson | undefined;
  return NextResponse.json({ ...p, servicosPadrao: custosPadrao(regra?.servicosPadrao) });
});

export const PATCH = withApi(async (
  req: Request,
  ctx: { params: Promise<{ id: string }> }
) => {
  const acesso = await exigirAcessoApi("Orçamentos");
  if (acesso instanceof NextResponse) return acesso;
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
