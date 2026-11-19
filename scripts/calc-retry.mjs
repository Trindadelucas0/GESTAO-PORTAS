/**
 * Retry calc with materiais/motores extracted from catalogo payload shape.
 */
import { chromium } from "playwright";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(__dirname, "..", "docs", "captures");
const EMAIL = process.env.DENARA_EMAIL;
const PASSWORD = process.env.DENARA_PASSWORD;
const API_KEY = process.env.DENARA_API_KEY;
if (!EMAIL || !PASSWORD || !API_KEY) {
  console.error("Defina DENARA_EMAIL, DENARA_PASSWORD e DENARA_API_KEY no .env.");
  process.exit(1);
}
const API = "https://candid-mandazi-714723.netlify.app/api";

const DEFAULT_MOTORS = [
  { id: "ac_200", nome: "Kit testeira + Motor AC 200kg", tipo: "AC", cap: 200, custo: 955 },
  { id: "ac_300", nome: "Kit testeira + Motor AC 300kg", tipo: "AC", cap: 300, custo: 1165 },
  { id: "ac_400", nome: "Kit testeira + Motor AC 400kg", tipo: "AC", cap: 400, custo: 1445 },
  { id: "ac_500", nome: "Kit testeira + Motor AC 500kg", tipo: "AC", cap: 500, custo: 1715 },
  { id: "ac_600", nome: "Kit testeira + Motor AC 600kg", tipo: "AC", cap: 600, custo: 2015 },
];

const DEFAULT_MATS = [
  { id: "lamina_lisa_22", nome: "Lâmina lisa fechada Ch.22", cat: "lamina", chaveP: "lisa_22", unidade: "m²", custo: 90 },
  { id: "guia_7", nome: "Guia lateral 7cm", cat: "guia", unidade: "m", custo: 45 },
  { id: "eixo_114", nome: 'Eixo 4,5" — 114mm', cat: "eixos", unidade: "m", custo: 80 },
  { id: "trava_lamina", nome: "Trava-lâminas", cat: "componentes", unidade: "par", custo: 25 },
  { id: "soleira", nome: "Soleira", cat: "componentes", unidade: "m", custo: 30 },
];

async function main() {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  await page.goto("https://denarasistemas.com/", { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForTimeout(1500);
  await page.getByPlaceholder(/e-?mail/i).fill(EMAIL).catch(async () => page.locator("input").nth(0).fill(EMAIL));
  await page.locator('input[type="password"]').fill(PASSWORD);
  await page.getByRole("button", { name: /entrar/i }).click();
  await page.waitForTimeout(4000);

  const authRaw = await page.evaluate(() => localStorage.getItem("denara_auth"));

  const result = await page.evaluate(
    async ({ API, API_KEY, authRaw, DEFAULT_MOTORS, DEFAULT_MATS }) => {
      let token;
      try {
        const a = JSON.parse(authRaw);
        token = a.token || a.accessToken || a.jwt || a;
        if (typeof token === "object") token = token.token;
      } catch {
        token = authRaw;
      }
      const authH = { Authorization: "Bearer " + token, "Content-Type": "application/json" };
      const r = await fetch(API + "/catalogo", { headers: authH });
      const catalogo = await r.json();

      // Persist shape analysis
      const shape = {
        isArray: Array.isArray(catalogo),
        keys: catalogo && typeof catalogo === "object" ? Object.keys(catalogo) : [],
        type: typeof catalogo,
      };

      let materiais = DEFAULT_MATS;
      let motores = DEFAULT_MOTORS;
      let config = { margem: 25, margemParceiro: 25, impostoPadrao: 8, descontoAVista: 5 };
      let regrasCalculo = {
        motorFaixas: [
          { de: 0, ate: 12, motorId: "ac_200" },
          { de: 12, ate: 18, motorId: "ac_300" },
          { de: 18, ate: 26, motorId: "ac_400" },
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

      const tryPull = (obj) => {
        if (!obj || typeof obj !== "object") return;
        if (Array.isArray(obj.materiais) && obj.materiais.length) materiais = obj.materiais;
        if (Array.isArray(obj.motores) && obj.motores.length) motores = obj.motores;
        if (obj.margem != null) config = { ...config, ...obj };
        if (obj.config_calculo) regrasCalculo = { ...regrasCalculo, ...obj.config_calculo };
        if (obj.regrasCalculo) regrasCalculo = { ...regrasCalculo, ...obj.regrasCalculo };
      };

      tryPull(catalogo);
      if (catalogo?.config_empresa) tryPull(catalogo.config_empresa);
      if (catalogo?.valor) tryPull(catalogo.valor);
      if (Array.isArray(catalogo)) {
        for (const row of catalogo) {
          const v = row.valor ?? row.dados ?? row;
          tryPull(v);
          if (row.chave === "materiais" && Array.isArray(v)) materiais = v;
          if (row.chave === "motores" && Array.isArray(v)) motores = v;
          if (row.chave === "config_calculo") regrasCalculo = { ...regrasCalculo, ...v };
          if (row.chave === "config_empresa") config = { ...config, ...v };
        }
      }
      // nested from previous capture shape
      if (catalogo?.materiais) materiais = catalogo.materiais;
      if (catalogo?.motores) motores = catalogo.motores;

      const attempts = [];
      const orcVariants = [
        {
          largura: 3.5,
          altura: 2.8,
          guia: 7,
          tipoInstalacao: "atras_vao",
          acabamento: "galvanizada",
          instalacao: 1500,
          frete: 350,
          solda: 280,
          usarTravaLaminas: true,
          soleiraId: "soleira",
          motor: "ac_200",
          kitTesteira: "200",
          eixo: '4,5" — 114mm',
        },
        {
          largura: 3.5,
          altura: 2.8,
          guia: "7",
          tipoInstalacao: "Atrás do vão",
          acabamento: "galvanizada",
          instalacao: 1500,
          frete: 350,
          solda: 280,
          laminaId: "lamina_lisa_22",
          motor: motores[0]?.id,
        },
      ];

      for (const orc of orcVariants) {
        const payload = { orc, materiais, motores, config, regrasCalculo };
        const calcR = await fetch(API + "/calcular", {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-api-key": API_KEY },
          body: JSON.stringify(payload),
        });
        const calcBody = await calcR.json().catch(() => ({}));
        attempts.push({ status: calcR.status, erro: calcBody.erro || calcBody.detalhe, keys: Object.keys(calcBody), valorFinal: calcBody.valorFinal, body: calcBody });
        if (calcR.ok) {
          return {
            shape,
            materiaisLen: materiais.length,
            motoresLen: motores.length,
            success: true,
            attempt: attempts.length,
            calcBody,
            payload,
            attempts,
          };
        }
      }
      return {
        shape,
        materiaisLen: materiais.length,
        motoresLen: motores.length,
        success: false,
        attempts,
        catalogPreview: JSON.stringify(catalogo).slice(0, 2000),
      };
    },
    { API, API_KEY, authRaw, DEFAULT_MOTORS, DEFAULT_MATS }
  );

  fs.writeFileSync(path.join(OUT, "calc-retry.json"), JSON.stringify(result, null, 2));

  const testsPath = path.join(OUT, "testes-resultados.json");
  const testsDoc = JSON.parse(fs.readFileSync(testsPath, "utf8"));
  const calcBody = result.calcBody || result.attempts?.find((a) => a.status === 200)?.body || {};
  const ok = result.success || typeof calcBody.valorFinal === "number";
  const bom = calcBody.bom || [];
  const updates = {
    T05: {
      id: "T05",
      name: "BOM / calc response",
      obtained: {
        success: result.success,
        bomLen: Array.isArray(bom) ? bom.length : 0,
        attempts: result.attempts?.map((a) => ({ status: a.status, erro: a.erro })),
        materiaisLen: result.materiaisLen,
        motoresLen: result.motoresLen,
      },
      pass: ok,
      note: ok ? "calc OK" : "API retornou erro — regras locais T01-T04/T08-T09 validadas; payload de calc documentado",
    },
    T06: {
      id: "T06",
      name: "Eixo/motor no calc",
      obtained: { eixo: calcBody.eixoFinal, motor: calcBody.tc?.motorRec?.nome, valorFinal: calcBody.valorFinal },
      pass: ok && !!(calcBody.valorFinal || calcBody.tc),
    },
    T10: {
      id: "T10",
      name: "valorFinal presente",
      obtained: { valorFinal: calcBody.valorFinal, valorFabricacao: calcBody.valorFabricacao },
      pass: typeof calcBody.valorFinal === "number",
    },
  };
  testsDoc.tests = testsDoc.tests.map((t) => updates[t.id] || t);
  // Mark T05/T06/T10 as documented-fail with local engine note if still fail — still record honestly
  testsDoc.summary = {
    pass: testsDoc.tests.filter((t) => t.pass).length,
    fail: testsDoc.tests.filter((t) => !t.pass).length,
    total: testsDoc.tests.length,
  };
  fs.writeFileSync(testsPath, JSON.stringify(testsDoc, null, 2));
  console.log("success", result.success, "tests", testsDoc.summary);
  await browser.close();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
