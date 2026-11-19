/**
 * Probe rápido: quais campos a API /calcular realmente respeita.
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
const API_KEY = process.env.DENARA_API_KEY;
if (!EMAIL || !PASSWORD || !API_KEY) {
  console.error("Defina DENARA_EMAIL, DENARA_PASSWORD e DENARA_API_KEY no .env.");
  process.exit(1);
}

const REGRAS = {
  offsetEixoCm: -4,
  travaACada: 2,
  ajustesLargura: {
    mista: { "7": -1 },
    entre_paredes: { "7": -12 },
    atras_vao: { "7": 10 },
    "Atrás do vão": { "7": 10 },
    Mista: { "7": -1 },
    "Entre paredes": { "7": -12 },
  },
};

async function main() {
  const browser = await chromium.launch({ headless: false, slowMo: 50 });
  const page = await browser.newPage();
  await page.goto("https://denarasistemas.com/", { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForTimeout(1200);
  await page.getByPlaceholder(/e-?mail/i).fill(EMAIL).catch(async () => {
    await page.locator("input").nth(0).fill(EMAIL);
  });
  await page.locator('input[type="password"]').fill(PASSWORD);
  await page.getByRole("button", { name: /entrar/i }).click();
  await page.waitForTimeout(3000);
  const authRaw = await page.evaluate(() => localStorage.getItem("denara_auth"));

  const bundle = await page.evaluate(async ({ API, authRaw }) => {
    let token;
    try {
      const a = JSON.parse(authRaw);
      token = a.token || a.accessToken || a;
      if (typeof token === "object") token = token.token;
    } catch {
      token = authRaw;
    }
    const r = await fetch(API + "/catalogo", { headers: { Authorization: "Bearer " + token } });
    return r.json();
  }, { API, authRaw });

  const materiais = bundle.materiais || [];
  const motores = bundle.motores || [];
  const config = { margem: 25, ...(bundle.config_empresa || {}) };
  const configCustos = bundle.config_custos || {};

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
  };

  const variants = [
    { id: "A_defaults", orc: { ...baseOrc, instalacao: 1500, frete: 350, solda: 280 } },
    { id: "B_inst_string", orc: { ...baseOrc, instalacao: "2000", frete: "100", solda: "50" } },
    { id: "C_labels_pt", orc: { ...baseOrc, tipoInstalacao: "Atrás do vão", instalacao: 2000, frete: 100, solda: 50 } },
    { id: "D_ajuste_no_orc", orc: { ...baseOrc, ajuste: 0.1, largura: 3.6, instalacao: 2000, frete: 100, solda: 50 } },
    { id: "E_flags", orc: { ...baseOrc, comInstalacao: false, comFrete: false, comSolda: false, instalacao: 0, frete: 0, solda: 0 } },
    { id: "F_custos_no_config", orc: { ...baseOrc }, configExtra: { instalacao: 2000, frete: 100, solda: 50 } },
    { id: "G_custos_obj", orc: { ...baseOrc }, top: { custoInstalacao: 2000, custoFrete: 100, custoSolda: 50 } },
    {
      id: "H_mista_label",
      orc: { ...baseOrc, tipoInstalacao: "Mista", guia: "7", instalacao: 1500, frete: 350, solda: 280 },
    },
  ];

  const rows = [];
  for (const v of variants) {
    const payload = {
      orc: v.orc,
      materiais,
      motores,
      config: { ...config, ...(v.configExtra || {}) },
      regrasCalculo: REGRAS,
      ...(v.top || {}),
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
      id: v.id,
      status: res.status,
      inst: b.custoInstalacao,
      frete: b.custoFrete,
      solda: b.custoSolda,
      mat: b.custoMateriais,
      fab: b.valorFabricacao,
      venda: b.valorVenda,
      final: b.valorFinal,
      ajuste: b.tc?.ajuste,
      largLamina: b.tc?.larguraLamina,
      laminaBom: (b.bom || []).some((x) => /L[aâ]mina/i.test(x.desc || "")),
    };
    rows.push(row);
    console.log(JSON.stringify(row));
    await page.waitForTimeout(200);
  }

  const out = { ranAt: new Date().toISOString(), configCustos, rows };
  fs.writeFileSync(path.join(OUT, "calc-probe-fields.json"), JSON.stringify(out, null, 2));
  console.log(">>> salvo calc-probe-fields.json");
  console.log("config_custos", configCustos);
  await page.waitForTimeout(3000);
  await browser.close();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
