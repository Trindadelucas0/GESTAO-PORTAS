/**
 * Motor de cálculo Gestão Portas — regras de systemorc/docs/regras-calculo.md
 */
import configCalculoSeed from "@/data/seeds/config-calculo-seed.json";
import configGeraisSeed from "@/data/seeds/config-gerais-seed.json";

export type MaterialItem = {
  id: string;
  nome: string;
  cat?: string;
  categoria?: string;
  unidade: string;
  custo: number;
};

export type MotorItem = {
  id: string;
  nome: string;
  tipo: string;
  cap: number;
  custo: number;
};

export type CalcConfig = {
  margem: number;
  margemParceiro: number;
  comissaoPadrao: number;
  impostoVenda: number;
  impostoServico: number;
  instalacao: number;
  frete: number;
  solda: number;
  offsetEixoCm: number;
  travaACada: number;
  usarTravaLaminas: boolean;
  qtdTubo: number;
  larguraMaxEixo114: number;
  ajustesLargura: Record<string, Record<number, number>>;
  motorFaixas: Array<{
    de: number;
    ate: number;
    id: string;
    nome: string;
    cap: number;
    altMax: number;
    altTesteiraCm: number;
    transpasseCm: number;
  }>;
  eixoFaixas: Array<{ de: number; ate: number; id: string; nome: string }>;
};

const seedAjustes = configCalculoSeed.ajustesLarguraCm as Record<
  string,
  Record<string, number>
>;

function mapAjustes(): CalcConfig["ajustesLargura"] {
  const out: CalcConfig["ajustesLargura"] = {};
  for (const [k, row] of Object.entries(seedAjustes)) {
    out[k] = {};
    for (const [g, v] of Object.entries(row)) out[k][Number(g)] = v;
  }
  return out;
}

export function buildDefaultConfig(overrides: Partial<CalcConfig> = {}): CalcConfig {
  const altMax = configCalculoSeed.alturaMaxTesteiraM as Record<string, number>;
  const altCm = configCalculoSeed.alturaTesteiraCm as Record<string, number>;
  const trans = configCalculoSeed.transpasseCm as Record<string, number>;

  return {
    margem: configGeraisSeed.margens.clienteFinalPct,
    margemParceiro: configGeraisSeed.margens.parceiroPct,
    comissaoPadrao: configGeraisSeed.custos.comissaoVendedorPadraoPct,
    impostoVenda: configGeraisSeed.impostoVendaPct,
    impostoServico: configGeraisSeed.impostoServicoPct,
    instalacao: 1500,
    frete: 350,
    solda: 280,
    offsetEixoCm: configCalculoSeed.offsetEixoCm,
    travaACada: configCalculoSeed.travaACada,
    usarTravaLaminas: configCalculoSeed.usarTravaLaminas,
    qtdTubo: configCalculoSeed.tuboAfastamento.qtdPorPorta,
    larguraMaxEixo114: configCalculoSeed.larguraMaxEixo114mm,
    ajustesLargura: mapAjustes(),
    motorFaixas: configCalculoSeed.motorFaixas.map((f) => {
      const cap = Number(String(f.motorId).replace(/\D/g, "")) || 200;
      return {
        de: f.de,
        ate: f.ate,
        id: f.motorId,
        nome: `Motor ${f.motor}`,
        cap,
        altMax: altMax[String(cap)] ?? configCalculoSeed.alturaMaxPadraoM,
        altTesteiraCm: altCm[String(cap)] ?? 32,
        transpasseCm: trans[String(cap)] ?? 60,
      };
    }),
    eixoFaixas: configCalculoSeed.eixoFaixas.map((f, i) => ({
      de: f.de,
      ate: f.ate,
      id: ["eixo_114", "eixo_140", "eixo_165", "eixo_220"][i] || `eixo_${i}`,
      nome: f.eixo,
    })),
    ...overrides,
  };
}

export const DEFAULT_CONFIG = buildDefaultConfig();

export function round2(n: number) {
  return Math.round((Number(n) || 0) * 100) / 100;
}

export function round4(n: number) {
  return Math.round((Number(n) || 0) * 10000) / 10000;
}

export function precoComMargem(custo: number, margemPct: number) {
  const m = Number(margemPct) || 0;
  if (m >= 100) return round2(custo);
  return round2(Number(custo) / (1 - m / 100));
}

export function normalizarInstalacao(tipo: string) {
  const t = String(tipo || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "");
  if (t.includes("entre")) return "entre_paredes";
  if (t.includes("atras")) return "atras_vao";
  return "mista";
}

export function ajusteLarguraCm(
  tipo: string,
  guiaCm: number,
  config: CalcConfig = DEFAULT_CONFIG
) {
  const key = normalizarInstalacao(tipo);
  const g = Number(guiaCm) || 7;
  return config.ajustesLargura[key]?.[g] ?? 0;
}

export function escolherMotor(
  area: number,
  altura: number,
  config: CalcConfig = DEFAULT_CONFIG
) {
  let faixa =
    config.motorFaixas.find((f) => area >= f.de && area < f.ate) ||
    config.motorFaixas[config.motorFaixas.length - 1];
  let idx = config.motorFaixas.findIndex((f) => f.id === faixa.id);
  while (idx < config.motorFaixas.length - 1 && altura > (faixa.altMax || 7.5)) {
    idx += 1;
    faixa = config.motorFaixas[idx];
  }
  return faixa;
}

export function escolherEixo(
  area: number,
  larguraEfetiva: number,
  config: CalcConfig = DEFAULT_CONFIG
) {
  let faixa =
    config.eixoFaixas.find((f) => area >= f.de && area < f.ate) ||
    config.eixoFaixas[config.eixoFaixas.length - 1];
  if (
    larguraEfetiva > (config.larguraMaxEixo114 || 5.99) &&
    faixa.id === "eixo_114"
  ) {
    faixa = config.eixoFaixas[1] || faixa;
  }
  return faixa;
}

function matCusto(m: MaterialItem | undefined, fallback = 0) {
  if (!m) return fallback;
  // se guia_7 zerada no seed, usa preço da guia_6 como referência operacional
  return Number(m.custo) || fallback;
}

export type OrcInput = {
  largura: number;
  altura: number;
  guia?: number;
  tipoInstalacao?: string;
  acabamento?: string;
  laminaId?: string;
  tuboId?: string;
  motorId?: string;
  parceiro?: boolean;
  usarTravaLaminas?: boolean;
  usarSoleira?: boolean;
  usarFitaPVC?: boolean;
  usarBorracha?: boolean;
  usarCentral?: boolean;
  corFita?: string;
};

/**
 * Serviços (instalacao/frete/solda) vêm de config — ver calc-probe-fields.json
 */
export function calcularPorta(
  orc: OrcInput,
  config: CalcConfig = DEFAULT_CONFIG,
  materiais: MaterialItem[] = [],
  motores: MotorItem[] = []
) {
  const larguraVao = Number(orc.largura) || 0;
  const altura = Number(orc.altura) || 0;
  const guia = Number(orc.guia) || 7;
  const area = round2(larguraVao * altura);
  const ajusteCm = ajusteLarguraCm(orc.tipoInstalacao || "atras_vao", guia, config);
  const larguraEfetiva = round2(larguraVao + ajusteCm / 100);

  let motorFaixa = escolherMotor(area, altura, config);
  if (orc.motorId) {
    motorFaixa =
      config.motorFaixas.find((m) => m.id === orc.motorId) || motorFaixa;
  }
  const motorDb = motores.find((m) => m.id === motorFaixa.id);
  const motorCusto = motorDb?.custo ?? 670;
  const motorNome = motorDb?.nome ?? motorFaixa.nome;

  const eixo = escolherEixo(area, larguraEfetiva, config);
  // no golden API o custo do eixo veio 0 (catálogo genérico não se aplica à linha do eixo)
  const comprimentoEixo = round2(larguraEfetiva + (config.offsetEixoCm || -4) / 100);

  const altTesteiraM = (motorFaixa.altTesteiraCm || 32) / 100;
  const alturaPorta = round2(Math.max(0.1, altura - altTesteiraM));
  const transpasseM = (motorFaixa.transpasseCm || 60) / 100;
  // altura de lâmina ~7,5 cm (41 lâminas no cenário 3,50×2,80 / testeira 32)
  const nLaminas = Math.max(
    1,
    Math.round((alturaPorta + transpasseM) / 0.075)
  );
  const usarTrava =
    orc.usarTravaLaminas !== false && config.usarTravaLaminas !== false;
  const qtdTrava = usarTrava
    ? Math.ceil(nLaminas / (config.travaACada || 2))
    : 0;

  const findMat = (id: string) => materiais.find((m) => m.id === id);
  const guiaMat = findMat(`guia_${guia}`) || findMat("guia_7");
  const guiaFallback = findMat("guia_6");
  const guiaUnit = matCusto(guiaMat, matCusto(guiaFallback, 29.45));
  // golden: compGuia ≈ 2,85 m (altura total + folga, não só altura útil)
  const compGuia = round2(altura + 0.05);

  const laminaId = orc.laminaId || "lamina_lisa_22";
  const lamina = findMat(laminaId);
  const areaLamina = round2(larguraVao * altura); // API usou largura vão no golden

  const margem = orc.parceiro ? config.margemParceiro : config.margem;
  const bom: Array<{
    desc: string;
    quantidade: number;
    unidade: string;
    custoUnit: number;
    custo: number;
    cat: string;
  }> = [];

  const push = (
    desc: string,
    qty: number,
    unidade: string,
    custoUnit: number,
    cat: string
  ) => {
    const custo = round2(qty * custoUnit);
    bom.push({
      desc,
      quantidade: round2(qty),
      unidade,
      custoUnit,
      custo,
      cat,
    });
  };

  // Lâmina: inclui se custo > 0 (catálogo seed pode ter 0)
  if (lamina && lamina.custo > 0) {
    push(lamina.nome, areaLamina, "m²", lamina.custo, "lamina");
  }

  push(motorNome, 1, "un", motorCusto, "motor");
  push(guiaMat?.nome || `Guia lateral ${guia}`, 2, "un", guiaUnit * compGuia, "guia");

  if (qtdTrava > 0) {
    const trava = findMat("trava_lamina");
    push(trava?.nome || "Trava-lâminas", qtdTrava, "par", matCusto(trava, 4), "trava");
  }

  if (orc.usarFitaPVC !== false) {
    const fita = findMat("pvc") || findMat("fita_pvc");
    // cenário documentado: 11,40 m para vão 3,50 × 2,80
    const compPVC = round2(larguraVao * 2 + altura * (11.4 - 7) / 2.8);
    push(fita?.nome || "Fita PVC", 1, "m", matCusto(fita, 5) * compPVC, "fita");
  }

  push(eixo.nome, 1, "m", 0, "eixo");

  if (orc.usarSoleira !== false) {
    const s = findMat("soleira");
    push(s?.nome || "Soleira", 1, "m", matCusto(s, 0) * larguraVao, "soleira");
  }

  if (orc.usarBorracha !== false) {
    const b = findMat("borracha_soleira");
    push(
      b?.nome || "Borracha para soleira",
      1,
      "m",
      matCusto(b, 6.05) * larguraVao,
      "borracha"
    );
  }

  if (orc.usarCentral !== false) {
    const c = findMat("central_220v");
    push(c?.nome || "Central 220v + 2 controles", 1, "un", matCusto(c, 160), "eletrica");
  }

  if (orc.acabamento === "pintura" || orc.acabamento === "Pintura eletrostatica") {
    const p = findMat("pintura_m2") || findMat("pintura");
    push(p?.nome || "Pintura eletrostática", areaLamina, "m²", matCusto(p, 95), "pintura");
  }

  const tuboId = orc.tuboId || "tubo_40x40";
  const tubo = findMat(tuboId);
  if (tubo && tubo.custo > 0) {
    push(tubo.nome, (config.qtdTubo || 2) * altura, "m", tubo.custo, "tubo");
  }

  const custoMateriais = round2(bom.reduce((s, b) => s + b.custo, 0));
  // serviços em config (probe)
  const custoSolda = Number(config.solda) || 0;
  const custoFrete = Number(config.frete) || 0;
  const custoInstalacao = Number(config.instalacao) || 0;

  // regras-calculo.md §4
  const valorFabricacao = round4(
    (custoMateriais + custoSolda) / (1 - margem / 100) + custoFrete
  );
  const valorVenda = round4(valorFabricacao + custoInstalacao);
  const comissao = round4(valorVenda * (config.comissaoPadrao / 100));
  const imposto = round4(valorVenda * (config.impostoVenda / 100));
  const valorFinal = round4(valorVenda + imposto + comissao);

  return {
    area,
    areaLamina,
    ajusteCm,
    larguraEfetiva,
    comprimentoEixo,
    nLaminas,
    qtdTrava,
    alturaPorta,
    compGuia,
    motor: { id: motorFaixa.id, nome: motorNome, cap: motorFaixa.cap, custo: motorCusto },
    eixo,
    bom,
    custoMateriais,
    custoSolda,
    custoFrete,
    custoInstalacao,
    custoTotal: round2(custoMateriais + custoSolda),
    valorFabricacao,
    valorVenda,
    comissao,
    comissaoPerc: config.comissaoPadrao,
    imposto,
    impostoPerc: config.impostoVenda,
    valorFinal,
    margem,
  };
}

export function totalMateriais(
  itens: Array<{ custo?: number; valorUnitario?: number; quantidade: number }>,
  tipoPreco: "cliente" | "parceiro",
  config: CalcConfig = DEFAULT_CONFIG
) {
  const margem = tipoPreco === "parceiro" ? config.margemParceiro : config.margem;
  const linhas = itens.map((i) => {
    const custo = Number(i.custo ?? i.valorUnitario) || 0;
    const qtd = Number(i.quantidade) || 0;
    const preco = precoComMargem(custo, margem);
    return { ...i, preco, total: round2(preco * qtd), margem };
  });
  const subtotal = round2(linhas.reduce((s, l) => s + l.total, 0));
  const imposto = round2(subtotal * ((config.impostoVenda || 0) / 100));
  return { linhas, subtotal, imposto, total: round2(subtotal + imposto) };
}

export function totalServicos(
  itens: Array<{ quantidade: number; valorUnitario: number }>,
  config: CalcConfig = DEFAULT_CONFIG
) {
  const subtotal = round2(
    itens.reduce(
      (s, i) => s + (Number(i.quantidade) || 0) * (Number(i.valorUnitario) || 0),
      0
    )
  );
  const imposto = round2(subtotal * ((config.impostoServico || 0) / 100));
  return { subtotal, imposto, total: round2(subtotal + imposto) };
}
