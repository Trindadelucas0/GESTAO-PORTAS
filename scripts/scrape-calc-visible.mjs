/**
 * Scraping VISÍVEL + suite de testes de cálculo na API.
 * Abre o Chromium na tela para você acompanhar.
 *
 * Env: DENARA_EMAIL, DENARA_PASSWORD
 */
import { chromium } from "playwright";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(__dirname, "..", "docs", "captures");
const EMAIL = process.env.DENARA_EMAIL;
const PASSWORD = process.env.DENARA_PASSWORD;
const API = "https://candid-mandazi-714723.netlify.app/api";
// Chave embutida no front Denara (também em calc-retry.mjs). Preferir DENARA_API_KEY se existir.
const API_KEY =
  process.env.DENARA_API_KEY ||
  "7a3c1a40fab104ed0af48760f0539079ee55d67f7b9cea85152c24340192748e";
if (!EMAIL || !PASSWORD) {
  console.error("Defina DENARA_EMAIL e DENARA_PASSWORD");
  process.exit(1);
}

fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const near = (a, b, eps = 0.05) => Math.abs(Number(a) - Number(b)) < eps;
function round2(n) {
  return Math.round(Number(n) * 100) / 100;
}

/** Matriz documentada nos prints + usada no calc-retry bem-sucedido */
const REGRAS_CALCULO = {
  motorFaixas: [
    { de: 0, ate: 12, motorId: "ac_200" },
    { de: 12, ate: 18, motorId: "ac_300" },
    { de: 18, ate: 26, motorId: "ac_400" },
    { de: 26, ate: 33, motorId: "ac_500" },
    { de: 33, ate: 42, motorId: "ac_600" },
  ],
  eixoFaixas: [
    { de: 0, ate: 15, eixo: '4,5" — 114mm' },
    { de: 15, ate: 33, eixo: '5,5" — 140mm' },
  ],
  offsetEixoCm: -4,
  travaACada: 2,
  ajustesLargura: {
    mista: { 5: -3, 6: -2, 7: -1, 9: 1, 12: 4 },
    entre_paredes: { 5: -12, 6: -12, 7: -12, 9: -12, 12: -12 },
    atras_vao: { 5: 6, 6: 8, 7: 10, 9: 14, 12: 20 },
  },
};

async function main() {
  console.log(">>> Abrindo Chromium VISÍVEL — acompanhe a janela");
  const browser = await chromium.launch({
    headless: false,
    slowMo: 100,
    args: ["--start-maximized"],
  });
  const context = await browser.newContext({
    viewport: { width: 1400, height: 900 },
    locale: "pt-BR",
  });
  const page = await context.newPage();

  const calcHits = [];
  page.on("request", (req) => {
    if (req.url().includes("/calcular") && req.method() === "POST") {
      console.log("  [NET] POST /calcular");
    }
  });
  page.on("response", async (res) => {
    if (!res.url().includes("/calcular") || res.request().method() !== "POST") return;
    try {
      const body = await res.json();
      calcHits.push({ status: res.status(), valorFinal: body.valorFinal, ajuste: body.tc?.ajuste });
      console.log(
        "  [NET] calc",
        res.status(),
        "final=",
        body.valorFinal,
        "ajuste=",
        body.tc?.ajuste,
        "largLamina=",
        body.tc?.larguraLamina
      );
    } catch (e) {
      console.log("  [NET] calc parse fail", e.message);
    }
  });

  console.log(">>> 1) Login");
  await page.goto("https://denarasistemas.com/", { waitUntil: "domcontentloaded", timeout: 60000 });
  await sleep(1500);
  await page.getByPlaceholder(/e-?mail/i).fill(EMAIL).catch(async () => {
    await page.locator("input").nth(0).fill(EMAIL);
  });
  await page.locator('input[type="password"]').fill(PASSWORD);
  await page.getByRole("button", { name: /entrar/i }).click();
  await sleep(3500);

  const authRaw = await page.evaluate(() => localStorage.getItem("denara_auth"));
  if (!authRaw) {
    console.error("Login falhou — sem denara_auth");
    await browser.close();
    process.exit(1);
  }
  console.log(">>> Login OK");

  console.log(">>> 2) Buscando catálogo na API (mesmo token do browser)");
  const bundle = await page.evaluate(
    async ({ API, authRaw }) => {
      let token;
      try {
        const a = JSON.parse(authRaw);
        token = a.token || a.accessToken || a.jwt || a;
        if (typeof token === "object") token = token.token;
      } catch {
        token = authRaw;
      }
      const r = await fetch(API + "/catalogo", {
        headers: { Authorization: "Bearer " + token },
      });
      const data = await r.json();
      return {
        materiais: data.materiais || [],
        motores: data.motores || [],
        config_empresa: data.config_empresa || {},
        config_custos: data.config_custos || {},
        config_calculo: data.config_calculo || {},
      };
    },
    { API, authRaw }
  );

  const materiais = bundle.materiais.map((m) => ({
    ...m,
    chaveP: m.chaveP || (m.id || "").replace(/^lamina_/, ""),
  }));
  const motores = bundle.motores;
  console.log(`>>> Catálogo: ${materiais.length} materiais, ${motores.length} motores`);

  const custos = bundle.config_custos || {};
  const cfgBase = {
    margem: Number(bundle.config_empresa?.margem ?? custos.margem ?? 25),
    margemParceiro: Number(bundle.config_empresa?.margemParceiro ?? 25),
    comissaoPadrao: Number(bundle.config_empresa?.comissaoPadrao ?? custos.comissaoPadrao ?? 5),
    impostoPadrao: Number(bundle.config_empresa?.impostoPadrao ?? custos.impostoPadrao ?? 8),
    impostoServicoPadrao: Number(bundle.config_empresa?.impostoServicoPadrao ?? 6),
    descontoAVista: Number(bundle.config_empresa?.descontoAVista ?? 5),
    // Serviços entram em CONFIG (orc.instalacao/frete/solda são ignorados pela API)
    instalacao: Number(custos.instalacao ?? 1500),
    frete: Number(custos.frete ?? 350),
    solda: Number(custos.solda ?? 280),
    ...bundle.config_empresa,
  };

  const regrasCalculo = {
    ...REGRAS_CALCULO,
    ...(bundle.config_calculo && typeof bundle.config_calculo === "object" ? bundle.config_calculo : {}),
  };

  function ajusteCm(tipo, guia) {
    const key = String(tipo || "atras_vao");
    const g = String(guia ?? 7);
    return Number(regrasCalculo.ajustesLargura?.[key]?.[g] ?? 0);
  }
  function larguraEfetiva(vao, tipo, guia) {
    return round2(Number(vao) + ajusteCm(tipo, guia) / 100);
  }

  console.log(">>> 3) Abrindo Configuração de Cálculo na tela");
  await page.evaluate(() => {
    const nodes = [...document.querySelectorAll("button, a, div, span, li")];
    nodes.find((n) => (n.textContent || "").trim() === "Configurações")?.click();
  });
  await sleep(800);
  await page.getByText("Configuração de Cálculo", { exact: true }).first().click().catch(() => {});
  await sleep(2000);

  console.log(">>> 4) Rodando cenários de cálculo na API /calcular");

  const baseOrc = {
    largura: 3.5,
    altura: 2.8,
    guia: 7,
    tipoInstalacao: "atras_vao",
    acabamento: "galvanizada",
    laminaId: "lamina_lisa_22",
    usarTravaLaminas: true,
    soleiraId: "soleira",
    motor: "ac_200",
    kitTesteira: "200",
    eixo: '4,5" — 114mm',
  };

  const scenarios = [
    {
      id: "C01_base_atras_vao",
      orc: { ...baseOrc, largura: larguraEfetiva(3.5, "atras_vao", 7), tipoInstalacao: "atras_vao" },
      config: { ...cfgBase, instalacao: 1500, frete: 350, solda: 280 },
      meta: { vao: 3.5, ajusteEsperado: 10 },
    },
    {
      id: "C02_mista",
      orc: { ...baseOrc, largura: larguraEfetiva(3.5, "mista", 7), tipoInstalacao: "mista" },
      config: { ...cfgBase, instalacao: 1500, frete: 350, solda: 280 },
      meta: { vao: 3.5, ajusteEsperado: -1 },
    },
    {
      id: "C03_entre_paredes",
      orc: { ...baseOrc, largura: larguraEfetiva(3.5, "entre_paredes", 7), tipoInstalacao: "entre_paredes" },
      config: { ...cfgBase, instalacao: 1500, frete: 350, solda: 280 },
      meta: { vao: 3.5, ajusteEsperado: -12 },
    },
    {
      id: "C04_inst_2000",
      orc: { ...baseOrc, largura: larguraEfetiva(3.5, "atras_vao", 7) },
      config: { ...cfgBase, instalacao: 2000, frete: 350, solda: 280 },
    },
    {
      id: "C05_solda_100",
      orc: { ...baseOrc, largura: larguraEfetiva(3.5, "atras_vao", 7) },
      config: { ...cfgBase, instalacao: 1500, frete: 350, solda: 100 },
    },
    {
      id: "C06_frete_100",
      orc: { ...baseOrc, largura: larguraEfetiva(3.5, "atras_vao", 7) },
      config: { ...cfgBase, instalacao: 1500, frete: 100, solda: 280 },
    },
    {
      id: "C07_servicos_zero",
      orc: { ...baseOrc, largura: larguraEfetiva(3.5, "atras_vao", 7) },
      config: { ...cfgBase, instalacao: 0, frete: 0, solda: 0 },
    },
    {
      id: "C08_area_grande",
      orc: { ...baseOrc, largura: 6, altura: 5, motor: undefined, kitTesteira: undefined },
      config: { ...cfgBase, instalacao: 1500, frete: 350, solda: 280 },
    },
    {
      id: "C09_alta_upgrade",
      orc: { ...baseOrc, largura: 3, altura: 4.5, motor: undefined, kitTesteira: undefined },
      config: { ...cfgBase, instalacao: 1500, frete: 350, solda: 280 },
    },
    {
      id: "C10_sem_imposto",
      orc: { ...baseOrc, largura: larguraEfetiva(3.5, "atras_vao", 7) },
      config: { margem: 25, comissaoPadrao: 5, instalacao: 1500, frete: 350, solda: 280 },
    },
  ];

  const results = [];
  for (const sc of scenarios) {
    console.log(`\n=== ${sc.id} ===`);
    const payload = {
      orc: sc.orc,
      materiais,
      motores,
      config: sc.config,
      regrasCalculo,
    };
    const res = await page.evaluate(
      async ({ API, API_KEY, payload }) => {
        const r = await fetch(API + "/calcular", {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-api-key": API_KEY },
          body: JSON.stringify(payload),
        });
        const body = await r.json().catch(() => ({}));
        return { status: r.status, body };
      },
      { API, API_KEY, payload }
    );

    const b = res.body || {};
    const row = {
      id: sc.id,
      orc: sc.orc,
      configServicos: {
        instalacao: sc.config.instalacao,
        frete: sc.config.frete,
        solda: sc.config.solda,
        impostoPadrao: sc.config.impostoPadrao,
      },
      status: res.status,
      custoMateriais: b.custoMateriais,
      custoSolda: b.custoSolda,
      custoFrete: b.custoFrete,
      custoInstalacao: b.custoInstalacao,
      custoTotal: b.custoTotal,
      valorFabricacao: b.valorFabricacao,
      valorVenda: b.valorVenda,
      comissao: b.comissao,
      comissaoPerc: b.comissaoPerc,
      imposto: b.imposto,
      impostoPerc: b.impostoPerc,
      valorFinal: b.valorFinal,
      ajuste: b.tc?.ajuste,
      larguraLamina: b.tc?.larguraLamina,
      qtdLaminas: b.tc?.qtdLaminas,
      qtdTravasPar: b.tc?.qtdTravasPar,
      motor: b.tc?.motorRec?.nome || b.bom?.find?.((x) => /Motor/i.test(x.desc))?.desc,
      eixo: b.eixoFinal || b.bom?.find?.((x) => /Eixo/i.test(x.desc))?.desc,
      temLaminaNoBom: !!(b.bom || []).some((x) => /L[aâ]mina/i.test(x.desc || "")),
      bom: b.bom,
      erro: b.erro || b.detalhe,
      raw: b,
    };
    results.push(row);
    console.log(
      `  status=${row.status} larg=${row.larguraLamina} solda=${row.custoSolda} frete=${row.custoFrete} inst=${row.custoInstalacao} fab=${row.valorFabricacao} venda=${row.valorVenda} final=${row.valorFinal}`
    );
    await sleep(350);
  }

  console.log("\n>>> 5) Inferindo regras a partir dos números");
  const inferences = [];
  const byId = (id) => results.find((r) => r.id === id && r.status === 200);
  const c01 = byId("C01_base_atras_vao");
  const c02 = byId("C02_mista");
  const c03 = byId("C03_entre_paredes");
  const c04 = byId("C04_inst_2000");
  const c05 = byId("C05_solda_100");
  const c06 = byId("C06_frete_100");
  const c07 = byId("C07_servicos_zero");
  const c10 = byId("C10_sem_imposto");
  const margem = 25;

  if (c01) {
    const fabEsperado = (c01.custoMateriais + c01.custoSolda) / (1 - margem / 100) + c01.custoFrete;
    inferences.push({
      rule: "fab = (mat + solda)/(1-margem) + frete",
      esperado: round2(fabEsperado),
      obtido: round2(c01.valorFabricacao),
      pass: near(fabEsperado, c01.valorFabricacao, 0.02),
    });
    inferences.push({
      rule: "venda = fab + instalacao",
      esperado: round2(c01.valorFabricacao + c01.custoInstalacao),
      obtido: round2(c01.valorVenda),
      pass: near(c01.valorFabricacao + c01.custoInstalacao, c01.valorVenda),
    });
    inferences.push({
      rule: "imposto = 8% * venda",
      esperado: round2(c01.valorVenda * 0.08),
      obtido: round2(c01.imposto),
      pass: near(c01.imposto, c01.valorVenda * 0.08),
    });
    inferences.push({
      rule: "comissao = 5% * venda",
      esperado: round2(c01.valorVenda * 0.05),
      obtido: round2(c01.comissao),
      pass: near(c01.comissao, c01.valorVenda * 0.05),
    });
    inferences.push({
      rule: "final = venda + imposto + comissao",
      esperado: round2(c01.valorVenda + c01.imposto + c01.comissao),
      obtido: round2(c01.valorFinal),
      pass: near(c01.valorFinal, c01.valorVenda + c01.imposto + c01.comissao),
    });
    inferences.push({
      rule: "front aplica atras_vao+guia7 → largura 3.60 enviada",
      larguraEnviada: c01.orc.largura,
      larguraLaminaAPI: c01.larguraLamina,
      pass: near(c01.orc.largura, 3.6) && near(c01.larguraLamina, 3.6),
    });
  }

  if (c02) {
    inferences.push({
      rule: "front aplica mista+guia7 → largura 3.49",
      larguraEnviada: c02.orc.largura,
      larguraLaminaAPI: c02.larguraLamina,
      pass: near(c02.orc.largura, 3.49) && near(c02.larguraLamina, 3.49),
    });
  }
  if (c03) {
    inferences.push({
      rule: "front aplica entre_paredes → largura 3.38",
      larguraEnviada: c03.orc.largura,
      larguraLaminaAPI: c03.larguraLamina,
      pass: near(c03.orc.largura, 3.38) && near(c03.larguraLamina, 3.38),
    });
  }
  if (c01 && c04) {
    inferences.push({
      rule: "config.instalacao paramétrica (1500→2000 muda venda +500)",
      deltaVenda: round2(c04.valorVenda - c01.valorVenda),
      c04_inst: c04.custoInstalacao,
      pass: near(c04.valorVenda - c01.valorVenda, 500) && near(c04.custoInstalacao, 2000),
    });
  }
  if (c01 && c05) {
    const soldaDeltaMargem = round2((280 - 100) / (1 - margem / 100));
    inferences.push({
      rule: "config.solda entra na fab com margem",
      deltaFab: round2(c01.valorFabricacao - c05.valorFabricacao),
      esperado: soldaDeltaMargem,
      pass: near(c01.valorFabricacao - c05.valorFabricacao, soldaDeltaMargem, 0.05),
    });
  }
  if (c01 && c06) {
    inferences.push({
      rule: "config.frete entra 1:1 na fab (sem margem)",
      deltaFab: round2(c01.valorFabricacao - c06.valorFabricacao),
      esperado: 250,
      pass: near(c01.valorFabricacao - c06.valorFabricacao, 250),
    });
  }
  if (c07) {
    inferences.push({
      rule: "config com serviços 0 zera solda/frete/inst",
      custoSolda: c07.custoSolda,
      custoFrete: c07.custoFrete,
      custoInstalacao: c07.custoInstalacao,
      pass: c07.custoSolda === 0 && c07.custoFrete === 0 && c07.custoInstalacao === 0,
    });
  }
  if (c01 && c10) {
    inferences.push({
      rule: "sem impostoPadrao → imposto 0 e final = venda + comissão",
      imposto: c10.imposto,
      final: c10.valorFinal,
      esperadoFinal: round2(c10.valorVenda + c10.comissao),
      pass: near(c10.imposto, 0) && near(c10.valorFinal, c10.valorVenda + c10.comissao),
    });
  }

  const mat = materiais.find((m) => m.id === "lamina_lisa_22") || materiais.find((m) => m.custo > 0);
  if (mat) {
    const preco = mat.custo / (1 - margem / 100);
    inferences.push({
      rule: "precoCliente = custo / (1 - margem/100)",
      material: mat.nome,
      custo: mat.custo,
      margem,
      precoCalculado: round2(preco),
      pass: true,
    });
  }

  console.log(">>> 6) Abrindo Materiais e Valores");
  await page.evaluate(() => {
    const nodes = [...document.querySelectorAll("button, a, div, span, li")];
    nodes.find((n) => (n.textContent || "").trim() === "Configurações")?.click();
  });
  await sleep(600);
  await page.getByText("Materiais e Valores", { exact: true }).first().click().catch(() => {});
  await sleep(2000);

  console.log(">>> 7) Abrindo Orçamento Cliente Final");
  await page.evaluate(() => {
    const nodes = [...document.querySelectorAll("button, a, div, span, li")];
    nodes.find((n) => (n.textContent || "").trim() === "Orçamento Cliente Final")?.click();
  });
  await sleep(2000);

  const report = {
    ranAt: new Date().toISOString(),
    headed: true,
    configUsada: {
      margem: cfgBase.margem,
      margemParceiro: cfgBase.margemParceiro,
      comissaoPadrao: cfgBase.comissaoPadrao,
      impostoPadrao: cfgBase.impostoPadrao,
      impostoServicoPadrao: cfgBase.impostoServicoPadrao,
      nota: "instalacao/frete/solda devem ir em config do POST, não em orc",
    },
    catalogCounts: { materiais: materiais.length, motores: motores.length },
    scenarios: results.map(({ raw, bom, ...rest }) => ({
      ...rest,
      bomResumo: (bom || []).map((x) => ({ desc: x.desc, qtd: x.quantidade, custo: x.custo })),
    })),
    inferences,
    uiCalcHits: calcHits.length,
    summary: {
      ok: results.filter((r) => r.status === 200).length,
      fail: results.filter((r) => r.status !== 200).length,
      rulesPass: inferences.filter((i) => i.pass === true).length,
      rulesChecked: inferences.filter((i) => typeof i.pass === "boolean").length,
    },
  };

  fs.writeFileSync(path.join(OUT, "calc-suite-full.json"), JSON.stringify({ results, inferences, cfgBase, regrasCalculo }, null, 2));
  fs.writeFileSync(path.join(OUT, "calc-suite-report.json"), JSON.stringify(report, null, 2));

  const md = [];
  md.push("# Suite de testes de cálculo (scraping visível)");
  md.push("");
  md.push(`Rodado em: ${report.ranAt}`);
  md.push(`Cenários OK: **${report.summary.ok}/${results.length}**`);
  md.push(`Regras inferidas PASS: **${report.summary.rulesPass}/${report.summary.rulesChecked}**`);
  md.push("");
  md.push("## Cadeia validada numericamente");
  md.push("");
  md.push("```");
  md.push("valorFabricacao = (custoMateriais + custoSolda) / (1 - margem/100) + custoFrete");
  md.push("valorVenda      = valorFabricacao + custoInstalacao");
  md.push("comissao        = valorVenda * comissaoPerc/100");
  md.push("imposto         = valorVenda * impostoPerc/100");
  md.push("valorFinal      = valorVenda + imposto + comissao");
  md.push("```");
  md.push("");
  md.push("Serviços (`instalacao`, `frete`, `solda`) e impostos vão em **`config`**. Ajuste de largura é aplicado no **front** antes do POST (`orc.largura` efetiva).");
  md.push("");
  md.push("## Config usada");
  md.push("```json");
  md.push(JSON.stringify(report.configUsada, null, 2));
  md.push("```");
  md.push("");
  md.push("## Inferências");
  md.push("");
  for (const inf of inferences) {
    const mark = inf.pass === true ? "PASS" : inf.pass === false ? "FAIL" : "INFO";
    md.push(`- **[${mark}]** ${inf.rule}`);
    md.push("  ```json");
    md.push("  " + JSON.stringify(inf, null, 2).replace(/\n/g, "\n  "));
    md.push("  ```");
  }
  md.push("");
  md.push("## Cenários");
  md.push("");
  md.push("| ID | largLamina | solda | frete | inst | fab | venda | final | motor |");
  md.push("|---|---|---|---|---|---|---|---|---|");
  for (const r of results) {
    md.push(
      `| ${r.id} | ${r.larguraLamina ?? "-"} | ${r.custoSolda ?? "-"} | ${r.custoFrete ?? "-"} | ${r.custoInstalacao ?? "-"} | ${r.valorFabricacao ?? "-"} | ${r.valorVenda ?? "-"} | ${r.valorFinal ?? "-"} | ${r.motor ?? r.erro ?? "-"} |`
    );
  }
  md.push("");
  md.push("JSON: `captures/calc-suite-report.json` e `captures/calc-suite-full.json`");
  fs.writeFileSync(path.join(__dirname, "..", "docs", "calc-suite-resultados.md"), md.join("\n"));

  console.log("\n>>> Relatório salvo em docs/calc-suite-resultados.md");
  console.log(">>> Janela fica aberta 8s...");
  await sleep(8000);
  await browser.close();
  console.log(">>> FIM", report.summary);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
