import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import bcrypt from "bcryptjs";

const COOKIE = "so_session";

/** Valores que não podem ir para produção (incluindo o placeholder do .env.example). */
const AUTH_SECRET_INSEGURO = new Set([
  "trocar-em-producao",
  "systemorc-dev-secret",
  "changeme",
  "secret",
]);

export class AuthConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AuthConfigError";
  }
}

function secret() {
  const valor = process.env.AUTH_SECRET?.trim() ?? "";
  if (process.env.NODE_ENV === "production") {
    if (!valor || valor.length < 16 || AUTH_SECRET_INSEGURO.has(valor)) {
      throw new AuthConfigError(
        "AUTH_SECRET não está definido para produção. Gere uma chave longa e exclusiva e coloque no ambiente antes de iniciar o sistema.",
      );
    }
  }
  return new TextEncoder().encode(valor || "dev-only-not-for-production");
}

export type SessionUser = { id: string; email: string; name: string };

export async function hashPassword(password: string) {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string) {
  return bcrypt.compare(password, hash);
}

export async function createSessionToken(user: SessionUser) {
  return new SignJWT({ ...user })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(secret());
}

export async function readSession(): Promise<SessionUser | null> {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    return {
      id: String(payload.id),
      email: String(payload.email),
      name: String(payload.name),
    };
  } catch (erro) {
    if (erro instanceof AuthConfigError) throw erro;
    return null;
  }
}

/** Server Actions: devolve o erro para o cliente em vez de executar sem login. */
export async function bloquearSemSessao(): Promise<{ ok: false; error: string } | null> {
  const session = await readSession();
  if (!session) return { ok: false, error: "Sessão expirada. Entre novamente." };
  return null;
}

export async function setSessionCookie(token: string) {
  const jar = await cookies();
  jar.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearSessionCookie() {
  const jar = await cookies();
  jar.delete(COOKIE);
}

export { COOKIE };
