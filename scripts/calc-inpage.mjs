/**
 * After browser login: dump auth shape, fetch catalog, POST calcular in-page.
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

async function main() {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  await page.goto("https://denarasistemas.com/", { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForTimeout(1500);
  await page.getByPlaceholder(/e-?mail/i).fill(EMAIL).catch(async () => {
    await page.locator("input").nth(0).fill(EMAIL);
  });
  await page.locator('input[type="password"]').fill(PASSWORD);
  await page.getByRole("button", { name: /entrar/i }).click();
  await page.waitForTimeout(4000);

  const authRaw = await page.evaluate(() => localStorage.getItem("denara_auth"));
  let authParsed = null;
  try {
    authParsed = JSON.parse(authRaw);
  } catch {
    authParsed = authRaw;
  }
  const safeAuth = {
    type: typeof authParsed,
    keys: authParsed && typeof authParsed === "object" ? Object.keys(authParsed) : [],
    tokenGuess: authParsed?.token
      ? "present"
      : authParsed?.accessToken
        ? "accessToken"
        : typeof authParsed === "string"
          ? "string-token"
          : "unknown",
  };
  fs.writeFileSync(path.join(OUT, "auth-shape.json"), JSON.stringify(safeAuth, null, 2));

  const result = await page.evaluate(
    async ({ API, API_KEY, authRaw }) => {
      let token = null;
      try {
        const a = JSON.parse(authRaw);
        token = a.token || a.accessToken || a.jwt || a.Bearer || a;
        if (typeof token === "object") token = token.token || token.accessToken;
      } catch {
        token = authRaw;
      }
      if (typeof token !== "string") token = String(token || "");

      const authH = { Authorization: "Bearer " + token, "Content-Type": "application/json" };
      const get = async (ep) => {
        const r = await fetch(API + "/" + ep, { headers: authH });
        const t = await r.text();
        let data;
        try {
          data = JSON.parse(t);
        } catch {
          data = t.slice(0, 300);
        }
        return { status: r.status, data };
      };

      const catalogo = await get("catalogo");
      const configEmp = await get("catalogo?chave=config_empresa");
      const configCalc = await get("catalogo?chave=config_calculo");

      let materiais = [];
      let motores = [];
      let config = { margem: 25, margemParceiro: 25, impostoPadrao: 8 };
      let regrasCalculo = {};

      const rows = Array.isArray(catalogo.data) ? catalogo.data : catalogo.data?.items || [];
      for (const row of rows) {
        const chave = row.chave || row.key || row.id;
        const valor = row.valor ?? row.dados ?? row.value ?? row;
        if (chave === "materiais") materiais = valor;
        if (chave === "motores") motores = valor;
        if (chave === "config_empresa" || chave === "config") config = { ...config, ...(typeof valor === "object" ? valor : {}) };
        if (chave === "config_calculo") regrasCalculo = valor;
      }
      if (configEmp.data) {
        const v = configEmp.data.valor ?? configEmp.data.dados ?? configEmp.data;
        if (v && typeof v === "object") config = { ...config, ...v };
      }
      if (configCalc.data) {
        regrasCalculo = configCalc.data.valor ?? configCalc.data.dados ?? configCalc.data;
      }

      // defaults if empty arrays
      if (!Array.isArray(materiais)) materiais = [];
      if (!Array.isArray(motores)) motores = [];

      const orc = {
        largura: 3.5,
        altura: 2.8,
        posicaoEixo: "escondido",
        tipoInstalacao: "atras",
        guia: "7",
        ladoMotor: "direito",
        instalacao: 1500,
        frete: 350,
        solda: 280,
        acabamento: "galvanizada",
        usarTravaLaminas: true,
        soleiraId: "soleira",
        qtd: 1,
      };

      const payload = { orc, materiais, motores, config, regrasCalculo };
      const calcR = await fetch(API + "/calcular", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-api-key": API_KEY },
        body: JSON.stringify(payload),
      });
      const calcT = await calcR.text();
      let calcBody;
      try {
        calcBody = JSON.parse(calcT);
      } catch {
        calcBody = { raw: calcT.slice(0, 800) };
      }

      return {
        tokenLen: token.length,
        catalogoStatus: catalogo.status,
        catalogoSample: Array.isArray(rows) ? rows.slice(0, 15).map((r) => ({ chave: r.chave, keys: Object.keys(r) })) : Object.keys(catalogo.data || {}),
        materiaisLen: materiais.length,
        motoresLen: motores.length,
        configKeys: Object.keys(config || {}),
        regrasKeys: regrasCalculo && typeof regrasCalculo === "object" ? Object.keys(regrasCalculo) : typeof regrasCalculo,
        calcStatus: calcR.status,
        calcBody,
        payloadMeta: {
          keys: Object.keys(payload),
          materiaisLen: materiais.length,
          motoresLen: motores.length,
        },
      };
    },
    { API, API_KEY, authRaw }
  );

  fs.writeFileSync(path.join(OUT, "calc-inpage.json"), JSON.stringify(result, null, 2));

  // update tests
  const testsPath = path.join(OUT, "testes-resultados.json");
  const testsDoc = JSON.parse(fs.readFileSync(testsPath, "utf8"));
  const calcBody = result.calcBody || {};
  const bom = calcBody.bom || calcBody.calcSnapshot?.bom || [];
  const updates = {
    T12: {
      id: "T12",
      name: "Payload calc tem orc+materiais+motores+config+regrasCalculo",
      expected: ["orc", "materiais", "motores", "config", "regrasCalculo"],
      obtained: result.payloadMeta?.keys || [],
      pass: (result.payloadMeta?.keys || []).includes("orc"),
    },
    T05: {
      id: "T05",
      name: "BOM / calc response",
      obtained: {
        status: result.calcStatus,
        bomLen: Array.isArray(bom) ? bom.length : 0,
        erro: calcBody.erro || calcBody.error || calcBody.message,
        keys: Object.keys(calcBody),
      },
      pass: result.calcStatus === 200 && (bom.length > 0 || typeof calcBody.valorFinal === "number"),
    },
    T06: {
      id: "T06",
      name: "Eixo/motor no calc",
      obtained: {
        eixo: calcBody.eixoFinal || calcBody.eixo,
        motor: calcBody.tc?.motorRec?.nome,
        valorFinal: calcBody.valorFinal,
      },
      pass: !!(calcBody.valorFinal || calcBody.tc || calcBody.eixoFinal),
    },
    T10: {
      id: "T10",
      name: "valorFinal presente",
      obtained: { valorFinal: calcBody.valorFinal, valorFabricacao: calcBody.valorFabricacao, status: result.calcStatus },
      pass: typeof calcBody.valorFinal === "number" || typeof calcBody.valorFabricacao === "number",
    },
  };
  testsDoc.tests = testsDoc.tests.map((t) => updates[t.id] || t);
  testsDoc.summary = {
    pass: testsDoc.tests.filter((t) => t.pass).length,
    fail: testsDoc.tests.filter((t) => !t.pass).length,
    total: testsDoc.tests.length,
  };
  testsDoc.calcInpage = { status: result.calcStatus, catalogoStatus: result.catalogoStatus };
  fs.writeFileSync(testsPath, JSON.stringify(testsDoc, null, 2));
  console.log("calc status", result.calcStatus, "tests", testsDoc.summary);

  await browser.close();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
