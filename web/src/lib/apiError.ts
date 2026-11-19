import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { AuthConfigError } from "@/lib/auth";

/** Mensagem única para "banco fora do ar", usada na API e na tela de login. */
export const DB_DOWN_MESSAGE =
  "Banco de dados indisponível. Verifique se o PostgreSQL está rodando.";

const DB_DOWN_CODES = ["P1000", "P1001", "P1002", "P1008", "P1017"];

/**
 * Identifica falhas de conexão/infra do banco (servidor fora, timeout de
 * handshake, conexão encerrada) em oposição a erros de regra de negócio.
 */
export function isDbUnavailable(e: unknown): boolean {
  if (e instanceof Prisma.PrismaClientInitializationError) return true;
  if (e instanceof Prisma.PrismaClientKnownRequestError) {
    return DB_DOWN_CODES.includes(e.code);
  }
  return false;
}

/**
 * Converte uma exceção em resposta de API.
 *
 * Nunca repassa o texto do Prisma ao cliente: ele inclui a connection string
 * (com senha). O detalhe fica no console do servidor.
 */
export function toApiError(e: unknown): NextResponse {
  if (e instanceof AuthConfigError) {
    console.error("[api]", e.message);
    return NextResponse.json({ error: e.message, code: "AUTH_CONFIG" }, { status: 500 });
  }
  if (isDbUnavailable(e)) {
    console.error("[api] banco indisponível:", e);
    return NextResponse.json(
      { error: DB_DOWN_MESSAGE, code: "DB_UNAVAILABLE" },
      { status: 503 },
    );
  }
  console.error("[api] erro não tratado:", e);
  return NextResponse.json(
    { error: "Erro interno. Tente novamente.", code: "INTERNAL" },
    { status: 500 },
  );
}

/**
 * Envolve um route handler do App Router. Repassa a Response do handler
 * intacta (inclusive PDF/XLSX) e só intercepta exceções.
 */
export function withApi<A extends unknown[], R extends Response>(
  handler: (...args: A) => Promise<R>,
) {
  return async (...args: A): Promise<Response> => {
    try {
      return await handler(...args);
    } catch (e) {
      return toApiError(e);
    }
  };
}
