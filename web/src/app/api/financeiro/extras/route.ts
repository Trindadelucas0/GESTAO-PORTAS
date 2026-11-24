import { NextResponse } from "next/server";
import { prisma } from "@/models/db/prisma";
import { exigirAcessoApi } from "@/lib/permissao";
import { withApi } from "@/lib/apiError";

export const GET = withApi(async () => {
  const acesso = await exigirAcessoApi("Financeiro");
  if (acesso instanceof NextResponse) return acesso;
  const extratos = await prisma.extratoBancario.findMany({ orderBy: { data: "desc" } });
  return NextResponse.json({ extratos });
});

export const POST = withApi(async (req: Request) => {
  const acesso = await exigirAcessoApi("Financeiro");
  if (acesso instanceof NextResponse) return acesso;
  const body = await req.json();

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
