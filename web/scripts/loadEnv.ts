import { existsSync, readFileSync } from "fs";
import path from "path";

/** Preenche process.env com o .env local sem sobrescrever o que já veio do ambiente. */
export function loadEnvFile(file = path.join(process.cwd(), ".env")) {
  if (!existsSync(file)) return;
  const text = readFileSync(file, "utf8");
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq <= 0) continue;
    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (process.env[key] === undefined) process.env[key] = value;
  }
}

export const ADMIN_EMAIL_PADRAO = "admin@admin.com";
export const ADMIN_PASSWORD_PADRAO = "admin123";

/** Mesma regra do seed: .env se existir, senão o administrador padrão da entrega. */
export function credenciaisAdmin() {
  loadEnvFile();
  return {
    email: (process.env.ADMIN_EMAIL || ADMIN_EMAIL_PADRAO).trim().toLowerCase(),
    password: process.env.ADMIN_PASSWORD || ADMIN_PASSWORD_PADRAO,
    name: (process.env.ADMIN_NAME || "Administrador").trim() || "Administrador",
  };
}
