/**
 * IDs do catálogo que o motor de cálculo procura pelo nome exato.
 * Ver src/models/calc/calcEngine.ts (findMat / motorFaixas).
 * Apagar ou renomear um destes faz o cálculo cair no valor padrão interno.
 */
export const MATERIAIS_DO_CALCULO: string[] = [
  "lamina_lisa_20",
  "lamina_lisa_22",
  "lamina_lisa_24",
  "lamina_trans_20",
  "lamina_trans_22",
  "lamina_trans_24",
  "guia_6",
  "guia_7",
  "guia_9",
  "guia_12",
  "tubo_40x40",
  "tubo_40x30",
  "tubo_40x60",
  "tubo_40x80",
  "trava_lamina",
  "pvc",
  "fita_pvc",
  "soleira",
  "borracha_soleira",
  "central_220v",
  "pintura_m2",
  "pintura",
  "eixo",
];

/** Gera um ID técnico a partir do nome: "Guia lateral 7cm" -> "guia_lateral_7cm". */
export function slugId(nome: string) {
  return String(nome)
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 48);
}

/** Aceita "1.234,56", "1234.56", "R$ 90,00" e devolve número. */
export function parseNumero(valor: unknown): number {
  const s = String(valor ?? "").replace(/[^\d,.-]/g, "");
  if (!s) return 0;
  const norm = s.includes(",") ? s.replace(/\./g, "").replace(",", ".") : s;
  const n = Number(norm);
  return Number.isFinite(n) ? n : 0;
}
