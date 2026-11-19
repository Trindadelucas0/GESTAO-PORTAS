import { NextResponse } from "next/server";
import { prisma } from "@/models/db/prisma";
import { DB_DOWN_MESSAGE, isDbUnavailable } from "@/lib/apiError";

// Sem cache: precisa refletir o estado atual do banco a cada chamada.
export const dynamic = "force-dynamic";

/**
 * GET /api/health — diagnóstico de conectividade com o banco.
 *
 * Não exige sessão de propósito: é usado justamente quando o login não
 * funciona. Responde apenas "up"/"down", nunca o detalhe do Prisma (que
 * carrega a connection string com senha).
 */
export async function GET() {
  const start = Date.now();
  try {
    await prisma.$queryRaw`select 1`;
    return NextResponse.json({ ok: true, db: "up", ms: Date.now() - start });
  } catch (e) {
    console.error("[health] falha ao consultar o banco:", e);
    return NextResponse.json(
      {
        ok: false,
        db: "down",
        ms: Date.now() - start,
        error: isDbUnavailable(e) ? DB_DOWN_MESSAGE : "Falha ao consultar o banco.",
      },
      { status: 503 },
    );
  }
}
