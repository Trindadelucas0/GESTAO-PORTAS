/** Abas gravadas no usuário e o prefixo de rota que cada uma libera. */
const REGRAS: { prefix: string; aba: string }[] = [
  { prefix: "/dashboard", aba: "Dashboard" },
  { prefix: "/propostas", aba: "Orçamentos" },
  { prefix: "/gestao", aba: "Orçamentos" },
  { prefix: "/vendas", aba: "Vendas" },
  { prefix: "/producao", aba: "Produção" },
  { prefix: "/expedicao", aba: "Expedição" },
  { prefix: "/compras", aba: "Compras" },
  { prefix: "/estoque", aba: "Estoque" },
  { prefix: "/pintura", aba: "Pintura" },
  { prefix: "/financeiro", aba: "Financeiro" },
  { prefix: "/cadastros", aba: "Cadastros" },
  { prefix: "/rh", aba: "RH" },
  { prefix: "/configuracoes", aba: "Configurações" },
  { prefix: "/usuarios", aba: "Usuários" },
];

/** `null` = todas as abas (usuário antigo, sem lista gravada). */
export function abasEfetivas(raw: unknown): string[] | null {
  if (!Array.isArray(raw)) return null;
  return raw.map((item) => String(item)).filter(Boolean);
}

export function abaDaRota(pathname: string): string | null {
  const regra = REGRAS.find((item) => pathname === item.prefix || pathname.startsWith(`${item.prefix}/`));
  return regra?.aba ?? null;
}

export function rotaPermitida(pathname: string, abas: string[] | null): boolean {
  if (abas == null) return true;
  const aba = abaDaRota(pathname);
  if (!aba) return true;
  return abas.includes(aba);
}
