import { NextResponse } from "next/server";
import { prisma } from "@/models/db/prisma";
import { readSession } from "@/lib/auth";
import { withApi } from "@/lib/apiError";

export const GET = withApi(async () => {
  const session = await readSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const [metas, extratos, vendasPeriodo] = await Promise.all([
    prisma.metaFinanceira.findMany({ orderBy: { inicio: "desc" } }),
    prisma.extratoBancario.findMany({ orderBy: { data: "desc" } }),
    prisma.venda.findMany(),
  ]);
  const metasComProgresso = metas.map((m) => {
    const realizado = vendasPeriodo
      .filter((v) => v.createdAt >= m.inicio && v.createdAt <= m.fim)
      .reduce((s, v) => s + v.valor, 0);
    return { ...m, realizado, progressoPct: m.valorMeta > 0 ? (realizado / m.valorMeta) * 100 : 0 };
  });
  return NextResponse.json({ metas: metasComProgresso, extratos });
});

export const POST = withApi(async (req: Request) => {
  const session = await readSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json();

  if (body.action === "meta") {
    if (!body.titulo || !body.valorMeta || !body.inicio || !body.fim) {
      return NextResponse.json({ error: "Preencha título, valor e período" }, { status: 400 });
    }
    const m = await prisma.metaFinanceira.create({
      data: {
        titulo: String(body.titulo),
        periodo: String(body.periodo || ""),
        valorMeta: Number(body.valorMeta),
        tipo: String(body.tipo || "vendas"),
        inicio: new Date(String(body.inicio)),
        fim: new Date(String(body.fim)),
      },
    });
    return NextResponse.json(m);
  }

  if (body.action === "delete_meta") {
    await prisma.metaFinanceira.delete({ where: { id: String(body.id) } });
    return NextResponse.json({ ok: true });
  }

  if (body.action === "extrato") {
    const e = await prisma.extratoBancario.create({
      data: {
        data: new Date(String(body.data)),
        descricao: String(body.descricao || ""),
        valor: Number(body.valor) || 0,
        tipo: String(body.tipo || "credito"),
      },
    });
    return NextResponse.json(e);
  }

  if (body.action === "conciliar") {
    const e = await prisma.extratoBancario.update({
      where: { id: String(body.id) },
      data: {
        conciliado: true,
        contaId: body.contaId ? String(body.contaId) : null,
      },
    });
    if (body.contaId) {
      const { baixarTitulo } = await import("@/models/services/baixarTitulo");
      try {
        await baixarTitulo({ contaId: String(body.contaId) });
      } catch {
        /* título já pago ou inexistente */
      }
    }
    return NextResponse.json(e);
  }

  if (body.action === "delete_extrato") {
    await prisma.extratoBancario.delete({ where: { id: String(body.id) } });
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "action inválida" }, { status: 400 });
});
