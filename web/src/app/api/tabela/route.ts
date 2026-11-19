import { NextResponse } from "next/server";
import { prisma } from "@/models/db/prisma";
import { exigirAcessoApi } from "@/lib/permissao";
import { withApi } from "@/lib/apiError";

export const GET = withApi(async () => {
  const acesso = await exigirAcessoApi("Configurações");
  if (acesso instanceof NextResponse) return acesso;
  const [materiais, motores, empresa] = await Promise.all([
    prisma.material.findMany({ orderBy: { nome: "asc" } }),
    prisma.motor.findMany({ orderBy: { cap: "asc" } }),
    prisma.empresaConfig.findUnique({ where: { id: 1 } }),
  ]);
  return NextResponse.json({
    materiais,
    motores,
    margem: empresa?.margemClientePct ?? 25,
  });
});

export const PATCH = withApi(async (req: Request) => {
  const acesso = await exigirAcessoApi("Configurações");
  if (acesso instanceof NextResponse) return acesso;
  const body = await req.json();
  if (body.kind === "material") {
    await prisma.material.update({
      where: { id: body.id },
      data: { custo: Number(body.custo) || 0 },
    });
  }
  return NextResponse.json({ ok: true });
});
