/** Base URL pública do app (domínio no .env). Sem barra no final. */
export function getAppBaseUrl() {
  return (process.env.NEXT_PUBLIC_APP_URL || "").replace(/\/$/, "");
}

/** Monta URL absoluta a partir de um path (ex.: `/o/abc123`). */
export function appUrl(path = "") {
  const base = getAppBaseUrl();
  if (!path) return base || "/";
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return base ? `${base}${normalized}` : normalized;
}
