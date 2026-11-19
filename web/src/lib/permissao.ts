import { NextResponse } from "next/server";
import { prisma } from "@/models/db/prisma";
import { readSession, type SessionUser } from "@/lib/auth";
import { abasEfetivas } from "@/lib/abas";

/** Mesma lista de abas do menu. Uma ou mais: basta ter qualquer uma. */
export async function exigirPermissao(modulos: string | string[]): Promise<
  | { ok: true; session: SessionUser; abas: string[] | null }
  | { ok: false; status: 401 | 403; error: string }
> {
  const session = await readSession();
  if (!session) return { ok: false, status: 401, error: "Unauthorized" };

  const usuario = await prisma.user.findUnique({
    where: { id: session.id },
    select: { abas: true },
  });
  if (!usuario) return { ok: false, status: 401, error: "Unauthorized" };

  const abas = abasEfetivas(usuario.abas);
  const exigidas = Array.isArray(modulos) ? modulos : [modulos];
  if (abas != null && !exigidas.some((aba) => abas.includes(aba))) {
    return { ok: false, status: 403, error: "Sem permissão para este módulo." };
  }
  return { ok: true, session, abas };
}

/** Rotas de API: 401 sem sessão, 403 sem a aba. `null` quando pode seguir. */
export async function exigirAcessoApi(modulos: string | string[]): Promise<SessionUser | NextResponse> {
  const resultado = await exigirPermissao(modulos);
  if (!resultado.ok) {
    return NextResponse.json({ error: resultado.error }, { status: resultado.status });
  }
  return resultado.session;
}

/** Server actions: devolve o erro pronto para `return`, ou `null` se a aba está liberada. */
export async function negarSemModulo(modulos: string | string[]): Promise<{ ok: false; error: string } | null> {
  const resultado = await exigirPermissao(modulos);
  if (resultado.ok) return null;
  if (resultado.status === 401) return { ok: false, error: "Sessão expirada. Entre novamente." };
  return { ok: false, error: resultado.error };
}
