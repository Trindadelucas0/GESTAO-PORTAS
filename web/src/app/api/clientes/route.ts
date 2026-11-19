import { NextResponse } from "next/server";
import { prisma } from "@/models/db/prisma";
import { readSession } from "@/lib/auth";
import { withApi } from "@/lib/apiError";

export const GET = withApi(async () => {
  const session = await readSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json(await prisma.cliente.findMany({ orderBy: { createdAt: "desc" } }));
});

export const POST = withApi(async (req: Request) => {
  const session = await readSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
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
