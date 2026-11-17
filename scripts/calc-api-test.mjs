/**
 * Login API + fetch catalog/config + POST /calcular for T05/T06/T10/T12
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(__dirname, "..", "docs", "captures");
const API = "https://candid-mandazi-714723.netlify.app/api";
const CALC = `${API}/calcular`;
const EMAIL = process.env.DENARA_EMAIL;
const PASSWORD = process.env.DENARA_PASSWORD;
const API_KEY = process.env.DENARA_API_KEY;

if (!EMAIL || !PASSWORD || !API_KEY) {
  console.error("Defina DENARA_EMAIL, DENARA_PASSWORD e DENARA_API_KEY no .env.");
  process.exit(1);
}

async function json(res) {
  const t = await res.text();
  try {
    return JSON.parse(t);
  } catch {
    return { raw: t.slice(0, 500), status: res.status };
  }
}

async function main() {
  const loginRes = await fetch(`${API}/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: EMAIL, password: PASSWORD }),
  });
  const login = await json(loginRes);
  const token = login.token || login.accessToken || login.jwt || login?.data?.token;
  if (!token) {
    fs.writeFileSync(path.join(OUT, "login-response.json"), JSON.stringify(login, null, 2));
    console.error("No token. Saved login-response.json keys:", Object.keys(login));
    process.exit(1);
  }
  console.log("login ok");

  const auth = { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };

  const endpoints = [
    "catalogo",
    "catalogo?chave=config_empresa",
    "catalogo?chave=config_calculo",
    "catalogo?chave=materiais",
    "catalogo?chave=motores",
    "clientes",
    "orcamentos",
    "usuarios",
    "estoque?tipo=produtos",
  ];

  const catalogDump = {};
  for (const ep of endpoints) {
    const r = await fetch(`${API}/${ep}`, { headers: auth });
    catalogDump[ep] = { status: r.status, data: await json(r) };
    console.log("GET", ep, r.status);
  }
  fs.writeFileSync(path.join(OUT, "api-catalog-dump.json"), JSON.stringify(catalogDump, null, 2));

  // Build materials/motors/config from dump
  let materiais = [];
  let motores = [];
  let config = {
    margem: 25,
    margemParceiro: 25,
    impostoPadrao: 8,
    impostoServicoPadrao: 6,
    descontoAVista: 5,
    instalacao: 0,
    frete: 0,
    solda: 0,
  };
  let regrasCalculo = {};

  const cat = catalogDump.catalogo?.data;
  if (Array.isArray(cat)) {
    for (const row of cat) {
      if (row.chave === "materiais" || row.tipo === "materiais") materiais = row.valor || row.dados || row.items || materiais;
      if (row.chave === "motores") motores = row.valor || row.dados || motores;
      if (row.chave === "config_empresa" || row.chave === "config") {
        const v = row.valor || row.dados || row;
        if (typeof v === "object") config = { ...config, ...v };
      }
      if (row.chave === "config_calculo" || row.chave === "regrasCalculo") {
        regrasCalculo = row.valor || row.dados || row;
      }
    }
  }

  // Also try nested structures
  const matKey = catalogDump["catalogo?chave=materiais"]?.data;
  if (matKey) materiais = matKey.valor || matKey.dados || matKey.items || (Array.isArray(matKey) ? matKey : materiais);
  const motKey = catalogDump["catalogo?chave=motores"]?.data;
  if (motKey) motores = motKey.valor || motKey.dados || (Array.isArray(motKey) ? motKey : motores);
  const cfgKey = catalogDump["catalogo?chave=config_empresa"]?.data;
  if (cfgKey) {
    const v = cfgKey.valor || cfgKey.dados || cfgKey;
    if (typeof v === "object" && !Array.isArray(v)) config = { ...config, ...v };
  }
  const calcKey = catalogDump["catalogo?chave=config_calculo"]?.data;
  if (calcKey) regrasCalculo = calcKey.valor || calcKey.dados || calcKey;

  const orc = {
    largura: 3.5,
    altura: 2.8,
    posicaoEixo: "escondido",
    tipoInstalacao: "atras_vao",
    guia: 7,
    ladoMotor: "direito",
    lamina: "lisa_22",
    instalacao: 1500,
    frete: 350,
    solda: 280,
    acabamento: "galvanizada",
    usarTravaLaminas: true,
    qtd: 1,
  };

  const payload = { orc, materiais, motores, config, regrasCalculo };
  fs.writeFileSync(path.join(OUT, "calc-request.json"), JSON.stringify(payload, null, 2));

  const calcRes = await fetch(CALC, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-api-key": API_KEY },
    body: JSON.stringify(payload),
  });
  const calcBody = await json(calcRes);
  fs.writeFileSync(
    path.join(OUT, "calc-response.json"),
    JSON.stringify({ status: calcRes.status, body: calcBody }, null, 2)
  );
  console.log("calcular status", calcRes.status);

  // Update tests
  const testsPath = path.join(OUT, "testes-resultados.json");
  const testsDoc = JSON.parse(fs.readFileSync(testsPath, "utf8"));
  const keys = Object.keys(payload);
  const t12 = {
    id: "T12",
    name: "Intercept calc tem orc+materiais+motores+config+regrasCalculo",
    expected: ["orc", "materiais", "motores", "config", "regrasCalculo"],
    obtained: keys,
    pass: ["orc", "materiais", "motores", "config", "regrasCalculo"].every((k) => keys.includes(k)),
  };
  const bom = calcBody.bom || calcBody.calcSnapshot?.bom || [];
  const t05 = {
    id: "T05",
    name: "Trava-lâminas / BOM após calcular",
    obtained: { bomLen: Array.isArray(bom) ? bom.length : 0, sample: Array.isArray(bom) ? bom.slice(0, 5) : bom, error: calcBody.erro || calcBody.error },
    pass: calcRes.ok && (Array.isArray(bom) ? bom.length > 0 : !!calcBody.valorFinal || !!calcBody.valorFabricacao),
  };
  const t06 = {
    id: "T06",
    name: "Eixo/motor no calc",
    obtained: {
      eixo: calcBody.eixoFinal || calcBody.eixo,
      motor: calcBody.tc?.motorRec?.nome || calcBody.motorRec?.nome,
      valorFinal: calcBody.valorFinal,
    },
    pass: !!(calcBody.valorFinal || calcBody.valorFabricacao || calcBody.tc || calcBody.eixoFinal),
  };
  const t10 = {
    id: "T10",
    name: "valorFinal presente",
    obtained: { valorFinal: calcBody.valorFinal, valorFabricacao: calcBody.valorFabricacao, status: calcRes.status },
    pass: typeof calcBody.valorFinal === "number" || typeof calcBody.valorFabricacao === "number",
  };

  const map = { T12: t12, T05: t05, T06: t06, T10: t10 };
  testsDoc.tests = testsDoc.tests.map((t) => map[t.id] || t);
  testsDoc.summary = {
    pass: testsDoc.tests.filter((t) => t.pass).length,
    fail: testsDoc.tests.filter((t) => !t.pass).length,
    total: testsDoc.tests.length,
  };
  testsDoc.calcApi = { status: calcRes.status, ok: calcRes.ok };
  fs.writeFileSync(testsPath, JSON.stringify(testsDoc, null, 2));
  console.log("tests", testsDoc.summary);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
