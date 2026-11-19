/**
 * Tema do PDF. A cor principal vem da proposta (corTema). Os tons derivados
 * são calculados a partir dela.
 * Unidade: pontos. A4 = 595 x 842 pt.
 */

export const NEUTROS = {
  texto: "#1f2937",
  textoSuave: "#4b5563",
  textoFraco: "#6b7280",
  borda: "#e5e7eb",
  fundoSuave: "#f8fafc",
  branco: "#ffffff",
  desconto: "#b91c1c",
};

export const FONTES = {
  normal: "Helvetica",
  negrito: "Helvetica-Bold",
  italico: "Helvetica-Oblique",
};

export const TAMANHOS = {
  minimo: 7,
  pequeno: 8,
  corpo: 9.5,
  destaque: 11,
  subtitulo: 13,
  titulo: 18,
  numeroProposta: 20,
  total: 16,
};

export const ESPACOS = {
  margemLateral: 40,
  margemTopo: 56,
  margemRodape: 62,
  alturaFaixaTopo: 118,
  entreSecoes: 18,
  raio: 6,
};

function paraRgb(hex: string): [number, number, number] {
  const limpo = /^#[0-9a-f]{6}$/i.test(hex) ? hex.slice(1) : "C62828";
  return [0, 2, 4].map((inicio) => parseInt(limpo.slice(inicio, inicio + 2), 16)) as [
    number,
    number,
    number,
  ];
}

function paraHex([r, g, b]: number[]): string {
  return `#${[r, g, b]
    .map((valor) => Math.round(Math.max(0, Math.min(255, valor))).toString(16).padStart(2, "0"))
    .join("")}`;
}

function misturar(hex: string, com: [number, number, number], proporcao: number): string {
  const base = paraRgb(hex);
  return paraHex(base.map((valor, indice) => valor + (com[indice] - valor) * proporcao));
}

export type CoresTema = {
  principal: string;
  escuro: string;
  claro: string;
  clarissimo: string;
  zebra: string;
  sobrePrincipal: string;
  sobrePrincipalSuave: string;
};

export function coresDoTema(corPrincipal: string): CoresTema {
  return {
    principal: paraHex(paraRgb(corPrincipal)),
    escuro: misturar(corPrincipal, [0, 0, 0], 0.35),
    claro: misturar(corPrincipal, [255, 255, 255], 0.82),
    clarissimo: misturar(corPrincipal, [255, 255, 255], 0.93),
    zebra: misturar(corPrincipal, [255, 255, 255], 0.955),
    sobrePrincipal: "#ffffff",
    sobrePrincipalSuave: misturar(corPrincipal, [255, 255, 255], 0.78),
  };
}
