import { NextResponse } from "next/server";
import { prisma } from "@/models/db/prisma";
import { readSession } from "@/lib/auth";
import { withApi } from "@/lib/apiError";

export const GET = withApi(async () => {
  const session = await readSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const list = await prisma.proposta.findMany({ orderBy: { updatedAt: "desc" } });
  return NextResponse.json(list);
});

export const POST = withApi(async (req: Request) => {
  const session = await readSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json();
  let clienteId = body.clienteId ? String(body.clienteId) : undefined;
  let clienteNome = String(body.clienteNome || "").trim();

  if (!clienteId && clienteNome) {
    const created = await prisma.cliente.create({
      data: {
        nome: clienteNome,
        telefone: body.telefone || "",
        cidade: body.cidade || "",
        userId: session.id,
      },
    });
    clienteId = created.id;
  } else if (clienteId && !clienteNome) {
    const c = await prisma.cliente.findUnique({ where: { id: clienteId } });
    clienteNome = c?.nome || "";
  }

  const proposta = await prisma.proposta.create({
    data: {
      tipo: body.tipo || "peca_completa",
      clienteId,
      clienteNome,
      userId: session.id,
      dados: body.dados || {},
      status: "rascunho",
    },
  });
  return NextResponse.json(proposta);
});
