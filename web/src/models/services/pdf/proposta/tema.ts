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

/**
 * Medidas da folha compacta (escala 1). Uma proposta típica cabe em uma A4
 * com estas medidas; conteúdos longos usam `metricas(escala)` para encolher.
 */
export const TAMANHOS = {
  minimo: 6.5,
  pequeno: 7.5,
  corpo: 8.5,
  destaque: 9.5,
  subtitulo: 11,
  titulo: 13.5,
  numeroProposta: 15,
  total: 12.5,
};

export const ESPACOS = {
  margemLateral: 28,
  margemTopo: 26,
  margemRodape: 32,
  alturaFaixaTopo: 64,
  entreSecoes: 8,
  raio: 4,
  folgaAssinatura: 6,
  paddingCartao: 6,
  paddingLinha: 3.5,
  logo: 40,
};

export type Metricas = {
  escala: number;
  tamanhos: { [K in keyof typeof TAMANHOS]: number };
  espacos: { [K in keyof typeof ESPACOS]: number };
};

function limitar(valor: number, minimo: number): number {
  return Math.max(minimo, Math.round(valor * 10) / 10);
}

/** Encolhe fontes e espaços juntos. `escala` 1 é o layout compacto padrão. */
export function metricas(escala = 1): Metricas {
  const fator = Math.min(1, Math.max(0.34, escala));
  const n = (valor: number, minimo: number) => limitar(valor * fator, minimo);
  return {
    escala: fator,
    tamanhos: {
      minimo: n(TAMANHOS.minimo, 5),
      pequeno: n(TAMANHOS.pequeno, 5.3),
      corpo: n(TAMANHOS.corpo, 5.6),
      destaque: n(TAMANHOS.destaque, 6),
      subtitulo: n(TAMANHOS.subtitulo, 6.8),
      titulo: n(TAMANHOS.titulo, 8),
      numeroProposta: n(TAMANHOS.numeroProposta, 8.5),
      total: n(TAMANHOS.total, 7.2),
    },
    espacos: {
      margemLateral: n(ESPACOS.margemLateral, 14),
      margemTopo: n(ESPACOS.margemTopo, 12),
      margemRodape: n(ESPACOS.margemRodape, 16),
      alturaFaixaTopo: n(ESPACOS.alturaFaixaTopo, 38),
      entreSecoes: n(ESPACOS.entreSecoes, 2.5),
      raio: n(ESPACOS.raio, 2),
      folgaAssinatura: n(ESPACOS.folgaAssinatura, 2),
      paddingCartao: n(ESPACOS.paddingCartao, 2),
      paddingLinha: n(ESPACOS.paddingLinha, 1.2),
      logo: n(ESPACOS.logo, 20),
    },
  };
}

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
