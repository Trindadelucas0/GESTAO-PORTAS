import { NextResponse } from "next/server";
import { prisma } from "@/models/db/prisma";
import { readSession } from "@/lib/auth";
import type { Prisma } from "@prisma/client";
import { withApi } from "@/lib/apiError";

function orcDados(body: Record<string, unknown>, whatsappFallback = "") {
  return {
    vendedor: String(body.vendedor || ""),
    whatsapp: String(body.whatsapp || whatsappFallback || ""),
    fornecedor: String(body.fornecedor || ""),
    unidade: String(body.unidade || "m²"),
    observacao: String(body.observacao || ""),
  };
}

async function resolveCliente(clienteIdRaw: unknown) {
  const clienteId = String(clienteIdRaw || "").trim();
  if (!clienteId) return null;
  return prisma.cliente.findUnique({ where: { id: clienteId } });
}

export const GET = withApi(async () => {
  const session = await readSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const [orcamentos, agenda, clientes] = await Promise.all([
    prisma.pinturaOrcamento.findMany({ orderBy: { createdAt: "desc" } }),
    prisma.pinturaAgenda.findMany({ orderBy: { data: "asc" } }),
    prisma.cliente.findMany({
      orderBy: { nome: "asc" },
      select: { id: true, nome: true, telefone: true, email: true, cidade: true },
    }),
  ]);
  return NextResponse.json({ orcamentos, agenda, clientes });
});

export const POST = withApi(async (req: Request) => {
  const session = await readSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json();

  if (body.action === "orcamento" || body.action === "update_orcamento") {
    const cliente = await resolveCliente(body.clienteId);
    if (!cliente) {
      return NextResponse.json({ error: "Selecione um cliente cadastrado" }, { status: 400 });
    }
    const area = Number(body.area) || 0;
    const unitario = Number(body.unitario) || 0;
    const total = body.total != null && body.total !== "" ? Number(body.total) : area * unitario;
    const data = {
      numero: String(body.numero || `P-${Date.now().toString().slice(-4)}`),
      clienteId: cliente.id,
      clienteNome: cliente.nome,
      cor: String(body.cor || ""),
      ral: String(body.ral || ""),
      area,
      unitario,
      total,
      dados: orcDados(body, cliente.telefone) as Prisma.InputJsonValue,
    };

    if (body.action === "update_orcamento") {
      const o = await prisma.pinturaOrcamento.update({
        where: { id: String(body.id) },
        data: {
          ...data,
          numero: String(body.numero || data.numero),
        },
      });
      return NextResponse.json(o);
    }

    const o = await prisma.pinturaOrcamento.create({ data });
    return NextResponse.json(o);
  }

  if (body.action === "delete_orcamento") {
    await prisma.pinturaOrcamento.delete({ where: { id: String(body.id) } });
    return NextResponse.json({ ok: true });
  }

  if (body.action === "agenda" || body.action === "update_agenda") {
    const cliente = await resolveCliente(body.clienteId);
    if (!cliente) {
      return NextResponse.json({ error: "Selecione um cliente cadastrado" }, { status: 400 });
    }
    const data = {
      data: new Date(String(body.data)),
      clienteId: cliente.id,
      clienteNome: cliente.nome,
      cor: String(body.cor || ""),
      ral: String(body.ral || ""),
      status: String(body.status || "agendado"),
      observacao: String(body.observacao || ""),
    };

    if (body.action === "update_agenda") {
      const a = await prisma.pinturaAgenda.update({
        where: { id: String(body.id) },
        data,
      });
      return NextResponse.json(a);
    }

    const a = await prisma.pinturaAgenda.create({ data });
    return NextResponse.json(a);
  }

  if (body.action === "agenda_status") {
    const a = await prisma.pinturaAgenda.update({
      where: { id: String(body.id) },
      data: { status: String(body.status || "concluido") },
    });
    return NextResponse.json(a);
  }

  if (body.action === "delete_agenda") {
    await prisma.pinturaAgenda.delete({ where: { id: String(body.id) } });
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "action inválida" }, { status: 400 });
});
