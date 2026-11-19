/**
 * Motor de cálculo local (regras validadas nos prints + testes T01–T04, T08–T09).
 * Não depende da API Netlify do Denara.
 */
export const DEFAULT_CONFIG = {
  margem: 25,
  margemParceiro: 25,
  comissaoPadrao: 5,
  impostoVenda: 8,
  impostoServico: 6,
  descontoAVista: 5,
  offsetEixoCm: -4,
  travaACada: 2,
  abaMergulhoCm: 5,
  qtdAba: 2,
  qtdTubo: 2,
  ajustesLargura: {
    mista: { 5: -3, 6: -2, 7: -1, 9: 1, 12: 4 },
    entre_paredes: { 5: -12, 6: -12, 7: -12, 9: -12, 12: -12 },
    atras_vao: { 5: 6, 6: 8, 7: 10, 9: 14, 12: 20 },
  },
  motorFaixas: [
    { de: 0, ate: 12, id: "ac_200", nome: "Motor AC 200kg", cap: 200, custo: 955, altMax: 3.5, altTesteiraCm: 32 },
    { de: 12, ate: 18, id: "ac_300", nome: "Motor AC 300kg", cap: 300, custo: 1165, altMax: 5, altTesteiraCm: 36 },
    { de: 18, ate: 26, id: "ac_400", nome: "Motor AC 400kg", cap: 400, custo: 1445, altMax: 6, altTesteiraCm: 36 },
    { de: 26, ate: 33, id: "ac_500", nome: "Motor AC 500kg", cap: 500, custo: 1715, altMax: 7.5, altTesteiraCm: 42 },
    { de: 33, ate: 39, id: "ac_600", nome: "Motor AC 600kg", cap: 600, custo: 2015, altMax: 7.5, altTesteiraCm: 42 },
    { de: 39, ate: 46, id: "ac_700", nome: "Motor AC 700kg", cap: 700, custo: 2265, altMax: 7.5, altTesteiraCm: 45 },
    { de: 46, ate: 52, id: "ac_800", nome: "Motor AC 800kg", cap: 800, custo: 2665, altMax: 7.5, altTesteiraCm: 45 },
    { de: 52, ate: 60, id: "ac_1000", nome: "Motor AC 1000kg", cap: 1000, custo: 3165, altMax: 7.5, altTesteiraCm: 50 },
    { de: 60, ate: 80, id: "ac_1300", nome: "Motor AC 1300kg", cap: 1300, custo: 3965, altMax: 7.5, altTesteiraCm: 50 },
    { de: 80, ate: 999, id: "ac_1500", nome: "Motor AC 1500kg", cap: 1500, custo: 4565, altMax: 7.5, altTesteiraCm: 50 },
  ],
  eixoFaixas: [
    { de: 0, ate: 18, nome: '4,5" — 114mm', id: "eixo_114", custoM: 80 },
    { de: 18, ate: 33, nome: '5,5" — 140mm', id: "eixo_140", custoM: 95 },
    { de: 33, ate: 46, nome: '6,5" — 165mm', id: "eixo_165", custoM: 110 },
    { de: 46, ate: 999, nome: '8,5" — 220mm', id: "eixo_220", custoM: 140 },
  ],
  larguraMaxEixo114: 5.99,
};

export const SEED_MATERIALS = [
  { id: "lamina_lisa_20", nome: "Lâmina lisa fechada Ch.20", categoria: "lamina", unidade: "m²", custo: 106.25 },
  { id: "lamina_lisa_22", nome: "Lâmina lisa fechada Ch.22", categoria: "lamina", unidade: "m²", custo: 90 },
  { id: "lamina_lisa_24", nome: "Lâmina lisa fechada Ch.24", categoria: "lamina", unidade: "m²", custo: 75 },
  { id: "lamina_trans_20", nome: "Lâmina transvision Ch.20", categoria: "lamina", unidade: "m²", custo: 133.2 },
  { id: "lamina_trans_22", nome: "Lâmina transvision Ch.22", categoria: "lamina", unidade: "m²", custo: 115.44 },
  { id: "lamina_trans_24", nome: "Lâmina transvision Ch.24", categoria: "lamina", unidade: "m²", custo: 96.2 },
  { id: "trava_lamina", nome: "Trava-lâminas", categoria: "componentes", unidade: "par", custo: 25 },
  { id: "fita_pvc", nome: "Fita PVC", categoria: "componentes", unidade: "m", custo: 8 },
  { id: "guia_5", nome: "Guia lateral 5cm", categoria: "guia", unidade: "m", custo: 35 },
  { id: "guia_6", nome: "Guia lateral 6cm", categoria: "guia", unidade: "m", custo: 40 },
  { id: "guia_7", nome: "Guia lateral 7cm", categoria: "guia", unidade: "m", custo: 45 },
  { id: "guia_9", nome: "Guia lateral 9cm", categoria: "guia", unidade: "m", custo: 55 },
  { id: "guia_12", nome: "Guia lateral 12cm", categoria: "guia", unidade: "m", custo: 70 },
  { id: "tubo_40x40", nome: "Tubo afastamento 40x40", categoria: "tubo", unidade: "m", custo: 28 },
  { id: "tubo_40x60", nome: "Tubo afastamento 40x60", categoria: "tubo", unidade: "m", custo: 32 },
  { id: "tubo_40x80", nome: "Tubo afastamento 40x80", categoria: "tubo", unidade: "m", custo: 38 },
  { id: "eixo_114", nome: 'Eixo 4,5" — 114mm', categoria: "eixos", unidade: "m", custo: 80 },
  { id: "eixo_140", nome: 'Eixo 5,5" — 140mm', categoria: "eixos", unidade: "m", custo: 95 },
  { id: "eixo_165", nome: 'Eixo 6,5" — 165mm', categoria: "eixos", unidade: "m", custo: 110 },
  { id: "eixo_220", nome: 'Eixo 8,5" — 220mm', categoria: "eixos", unidade: "m", custo: 140 },
  { id: "borracha_soleira", nome: "Borracha para soleira", categoria: "componentes", unidade: "m", custo: 12 },
  { id: "soleira", nome: "Soleira", categoria: "componentes", unidade: "m", custo: 30 },
  { id: "pintura", nome: "Pintura eletrostática", categoria: "pintura", unidade: "m²", custo: 45 },
];

export function round2(n) {
  return Math.round((Number(n) || 0) * 100) / 100;
}

export function precoComMargem(custo, margemPct) {
  const m = Number(margemPct) || 0;
  if (m >= 100) return round2(custo);
  return round2(Number(custo) / (1 - m / 100));
}

export function normalizarInstalacao(tipo) {
  const t = String(tipo || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "");
  if (t.includes("entre")) return "entre_paredes";
  if (t.includes("atras") || t.includes("atrás")) return "atras_vao";
  return "mista";
}

export function ajusteLarguraCm(tipo, guiaCm, config = DEFAULT_CONFIG) {
  const key = normalizarInstalacao(tipo);
  const g = Number(guiaCm) || 7;
  return config.ajustesLargura[key]?.[g] ?? 0;
}

export function escolherMotor(area, altura, config = DEFAULT_CONFIG) {
  let faixa = config.motorFaixas.find((f) => area >= f.de && area < f.ate) || config.motorFaixas.at(-1);
  let idx = config.motorFaixas.findIndex((f) => f.id === faixa.id);
  while (idx < config.motorFaixas.length - 1 && altura > (faixa.altMax || 7.5)) {
    idx += 1;
    faixa = config.motorFaixas[idx];
  }
  return faixa;
}

export function escolherEixo(area, larguraEfetiva, config = DEFAULT_CONFIG) {
  let faixa = config.eixoFaixas.find((f) => area >= f.de && area < f.ate) || config.eixoFaixas.at(-1);
  if (larguraEfetiva > (config.larguraMaxEixo114 || 5) && faixa.id === "eixo_114") {
    faixa = config.eixoFaixas[1] || faixa;
  }
  return faixa;
}

/**
 * Calcula orçamento de porta completa.
 */
export function calcularPorta(orc, config = DEFAULT_CONFIG, materiais = SEED_MATERIALS) {
  const largura = Number(orc.largura) || 0;
  const altura = Number(orc.altura) || 0;
  const guia = Number(orc.guia) || 7;
  const area = round2(largura * altura);
  const ajusteCm = ajusteLarguraCm(orc.tipoInstalacao, guia, config);
  const larguraEfetiva = round2(largura + ajusteCm / 100);
  const areaLamina = round2(larguraEfetiva * altura);

  let motor = escolherMotor(area, altura, config);
  if (orc.motorId) {
    motor = config.motorFaixas.find((m) => m.id === orc.motorId) || motor;
  }
  const eixo = escolherEixo(area, larguraEfetiva, config);
  const comprimentoEixo = round2(larguraEfetiva + (config.offsetEixoCm || -4) / 100);

  // approx lâminas: altura / 0.077 (~7.7cm por lâmina típica) — documentado como estimativa
  const nLaminas = Math.max(1, Math.ceil(altura / 0.077));
  const usarTrava = orc.usarTravaLaminas !== false;
  const qtdTrava = usarTrava ? Math.ceil(nLaminas / (config.travaACada || 7)) : 0;

  const findMat = (id) => materiais.find((m) => m.id === id);
  const laminaId = orc.laminaId || "lamina_lisa_22";
  const lamina = findMat(laminaId) || findMat("lamina_lisa_22");
  const guiaMat = findMat(`guia_${guia}`) || findMat("guia_7");
  const tuboId = orc.tuboId || "tubo_40x40";
  const tubo = findMat(tuboId);

  const margem = orc.parceiro ? config.margemParceiro : config.margem;
  const bom = [];

  const push = (desc, qty, unidade, custoUnit, cat) => {
    const custo = round2(qty * custoUnit);
    const venda = precoComMargem(custo, margem);
    bom.push({ desc, quantidade: round2(qty), unidade, custoUnit, custo, venda, cat });
  };

  if (lamina) push(lamina.nome, areaLamina, "m²", lamina.custo, "lamina");
  if (guiaMat) push(guiaMat.nome, altura * 2, "m", guiaMat.custo, "guia");
  if (tubo) push(tubo.nome, largura * (config.qtdTubo || 2), "m", tubo.custo, "tubo");
  push(eixo.nome, comprimentoEixo, "m", eixo.custoM || 80, "eixo");
  push(motor.nome, 1, "un", motor.custo, "motor");
  if (qtdTrava > 0) {
    const trava = findMat("trava_lamina");
    push(trava?.nome || "Trava-lâminas", qtdTrava, "par", trava?.custo || 25, "trava");
  }
  if (orc.usarSoleira !== false) {
    const s = findMat("soleira");
    push(s?.nome || "Soleira", larguraEfetiva, "m", s?.custo || 30, "soleira");
  }
  if (orc.usarFitaPVC) {
    const f = findMat("fita_pvc");
    push(f?.nome || "Fita PVC", larguraEfetiva * 2, "m", f?.custo || 8, "fita");
  }
  if (orc.acabamento === "pintura") {
    const p = findMat("pintura");
    push(p?.nome || "Pintura eletrostática", areaLamina, "m²", p?.custo || 45, "pintura");
  }

  const custoMateriais = round2(bom.reduce((s, b) => s + b.custo, 0));
  const valorMateriaisComMargem = round2(bom.reduce((s, b) => s + b.venda, 0));
  const custoInstalacao = Number(orc.instalacao) || 0;
  const custoFrete = Number(orc.frete) || 0;
  const custoSolda = Number(orc.solda) || 0;
  const valorFabricacao = round2(valorMateriaisComMargem + custoSolda);
  let valorFinal = round2(valorFabricacao + custoInstalacao + custoFrete);

  const impostoPct = config.impostoVenda || 0;
  const valorComImposto = round2(valorFinal * (1 + impostoPct / 100));

  let desconto = 0;
  if (orc.descontoTipo === "valor") desconto = Number(orc.desconto) || 0;
  else if (orc.desconto) desconto = round2(valorComImposto * (Number(orc.desconto) / 100));
  const valorAposDesconto = round2(Math.max(0, valorComImposto - desconto));

  return {
    area,
    areaLamina,
    ajusteCm,
    larguraEfetiva,
    comprimentoEixo,
    nLaminas,
    qtdTrava,
    motor,
    eixo,
    bom,
    custoMateriais,
    valorMateriaisComMargem,
    custoInstalacao,
    custoFrete,
    custoSolda,
    valorFabricacao,
    valorFinal: valorAposDesconto,
    valorAntesDesconto: valorComImposto,
    impostoPct,
    margem,
  };
}

export function calcularLinhaMaterial(item, tipoPreco, config = DEFAULT_CONFIG) {
  const margem = tipoPreco === "parceiro" ? config.margemParceiro : config.margem;
  const custo = Number(item.custo ?? item.valorUnitario) || 0;
  const qtd = Number(item.quantidade) || 0;
  const preco = precoComMargem(custo, margem);
  return { preco, total: round2(preco * qtd), margem };
}

export function totalMateriais(itens, tipoPreco, config = DEFAULT_CONFIG) {
  const linhas = itens.map((i) => ({ ...i, ...calcularLinhaMaterial(i, tipoPreco, config) }));
  const subtotal = round2(linhas.reduce((s, l) => s + l.total, 0));
  const imposto = round2(subtotal * ((config.impostoVenda || 0) / 100));
  return { linhas, subtotal, imposto, total: round2(subtotal + imposto) };
}

export function totalServicos(itens, config = DEFAULT_CONFIG) {
  const subtotal = round2(itens.reduce((s, i) => s + (Number(i.quantidade) || 0) * (Number(i.valorUnitario) || 0), 0));
  const imposto = round2(subtotal * ((config.impostoServico || 0) / 100));
  return { subtotal, imposto, total: round2(subtotal + imposto) };
}
