export const FORMAS_PAGAMENTO = ["Dinheiro", "Pix", "Cartão", "Boleto"] as const;
export type FormaPagamento = (typeof FORMAS_PAGAMENTO)[number];

export const TIPOS_CONTA_CAIXA = [
  { value: "caixa", label: "Caixa físico" },
  { value: "banco", label: "Conta bancária" },
  { value: "cartao", label: "Cartão de crédito" },
] as const;

export function isTituloVencido(c: { status: string; vencimento: Date | null }) {
  if (c.status === "pago" || !c.vencimento) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const venc = new Date(c.vencimento);
  venc.setHours(0, 0, 0, 0);
  return venc < today;
}

export function saldoAberto(c: { valor: number; valorPago?: number | null; status: string }) {
  if (c.status === "pago") return 0;
  const pago = Number(c.valorPago) || 0;
  return Math.max(0, Math.round((c.valor - pago) * 100) / 100);
}

export function isParcial(c: { valor: number; valorPago?: number | null; status: string }) {
  const pago = Number(c.valorPago) || 0;
  return c.status !== "pago" && pago > 0 && pago < c.valor;
}

/** Status operacional exibido na UI (não muda o valor no banco). */
export function labelStatusTitulo(
  tipo: "receber" | "pagar",
  c: { status: string; vencimento: Date | null; valor: number; valorPago?: number | null }
) {
  if (c.status === "pago") return tipo === "receber" ? "recebido" : "pago";
  if (isParcial(c)) return "parcial";
  if (isTituloVencido(c)) return "atrasado";
  return "pendente";
}

export function labelAcaoBaixa(tipo: "receber" | "pagar") {
  return tipo === "receber" ? "Baixar" : "Baixar";
}

export function formatDateBr(d: Date | null | undefined) {
  if (!d) return "—";
  return new Date(d).toLocaleDateString("pt-BR");
}

export function monthKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export function dateKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function parseDateKey(value: string | undefined, fallback = new Date()) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value || "");
  if (!match) return startOfDay(fallback);

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const parsed = new Date(year, month - 1, day);
  if (parsed.getFullYear() !== year || parsed.getMonth() !== month - 1 || parsed.getDate() !== day) {
    return startOfDay(fallback);
  }
  return startOfDay(parsed);
}

export function addMonthsClamped(date: Date, amount: number) {
  const target = new Date(date.getFullYear(), date.getMonth() + amount, 1);
  const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  target.setDate(Math.min(date.getDate(), lastDay));
  return startOfDay(target);
}

export function lastNMonths(n: number) {
  const out: { key: string; label: string; start: Date; end: Date }[] = [];
  const now = new Date();
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const end = new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59);
    const label = d.toLocaleDateString("pt-BR", { month: "short", year: "2-digit" });
    out.push({ key: monthKey(d), label, start: d, end });
  }
  return out;
}

export function parseMonthKey(key: string) {
  const [y, m] = key.split("-").map(Number);
  const start = new Date(y, m - 1, 1);
  const end = new Date(y, m, 0, 23, 59, 59);
  return { start, end, label: start.toLocaleDateString("pt-BR", { month: "long", year: "numeric" }) };
}

export function startOfDay(d = new Date()) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

export function endOfDay(d = new Date()) {
  const x = new Date(d);
  x.setHours(23, 59, 59, 999);
  return x;
}

export function isSameDay(a: Date | null | undefined, b: Date) {
  if (!a) return false;
  return startOfDay(a).getTime() === startOfDay(b).getTime();
}

export function periodRange(kind: "dia" | "semana" | "mes", ref = new Date()) {
  const base = startOfDay(ref);
  if (kind === "dia") {
    return { start: base, end: endOfDay(base) };
  }
  if (kind === "semana") {
    const day = base.getDay();
    const mondayOffset = day === 0 ? -6 : 1 - day;
    const start = new Date(base);
    start.setDate(base.getDate() + mondayOffset);
    const end = endOfDay(new Date(start));
    end.setDate(start.getDate() + 6);
    return { start, end };
  }
  const start = new Date(base.getFullYear(), base.getMonth(), 1);
  const end = new Date(base.getFullYear(), base.getMonth() + 1, 0, 23, 59, 59, 999);
  return { start, end };
}

export function todayIsoDate() {
  return dateKey(new Date());
}
