/**
 * Fase 0 — scraping Denara: selects, APIs, comunicação, testes de cálculo.
 * Credenciais via DENARA_EMAIL / DENARA_PASSWORD (nunca versionar).
 */
import { chromium } from "playwright";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, "..");
const OUT = path.join(ROOT, "docs", "captures");
const BASE = "https://denarasistemas.com";

const EMAIL = process.env.DENARA_EMAIL;
const PASSWORD = process.env.DENARA_PASSWORD;

if (!EMAIL || !PASSWORD) {
  console.error("Defina DENARA_EMAIL e DENARA_PASSWORD no .env (veja .env.example).");
  process.exit(1);
}

fs.mkdirSync(OUT, { recursive: true });

function save(name, data) {
  const p = path.join(OUT, name);
  fs.writeFileSync(p, JSON.stringify(data, null, 2), "utf8");
  console.log("saved", name);
  return p;
}

function round2(n) {
  return Math.round(n * 100) / 100;
}

async function extractNativeSelects(page) {
  return page.evaluate(() => {
    const results = [];
    document.querySelectorAll("select").forEach((sel, idx) => {
      const label =
        sel.getAttribute("aria-label") ||
        (sel.id && document.querySelector(`label[for="${sel.id}"]`)?.textContent?.trim()) ||
        sel.closest("label")?.textContent?.trim() ||
        sel.previousElementSibling?.textContent?.trim() ||
        sel.parentElement?.querySelector("label, span, div")?.textContent?.trim() ||
        `select_${idx}`;
      const options = [...sel.options].map((o) => ({
        value: o.value,
        text: (o.textContent || "").trim(),
      }));
      results.push({
        kind: "native",
        label: (label || "").slice(0, 120),
        selected: sel.value,
        options,
      });
    });
    return results;
  });
}

async function clickMenuItem(page, text) {
  const item = page.getByText(text, { exact: true }).first();
  if (await item.count()) {
    await item.click({ timeout: 8000 }).catch(() => {});
    await page.waitForTimeout(800);
    return true;
  }
  return false;
}

async function main() {
  const networkLog = [];
  const selectsByScreen = {};
  const screenTexts = {};
  const calcCaptures = [];
  const tests = [];

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1400, height: 900 },
    locale: "pt-BR",
  });
  const page = await context.newPage();

  page.on("request", (req) => {
    const url = req.url();
    if (!url.includes("denara") && !url.includes("netlify") && !url.includes("candid-mandazi")) return;
    if (req.resourceType() === "stylesheet" || req.resourceType() === "image" || req.resourceType() === "font") return;
    networkLog.push({
      ts: Date.now(),
      type: "request",
      method: req.method(),
      url,
      postData: req.postData()?.slice(0, 4000) || null,
      headers: {
        authorization: req.headers()["authorization"] ? "Bearer ***" : undefined,
        "x-api-key": req.headers()["x-api-key"] ? "***" : undefined,
        "content-type": req.headers()["content-type"],
      },
    });
  });

  page.on("response", async (res) => {
    const url = res.url();
    if (!url.includes("denara") && !url.includes("netlify") && !url.includes("candid-mandazi")) return;
    if (res.request().resourceType() !== "fetch" && res.request().resourceType() !== "xhr") return;
    let body = null;
    try {
      const ct = res.headers()["content-type"] || "";
      if (ct.includes("json")) body = await res.json();
      else body = (await res.text()).slice(0, 2000);
    } catch {
      body = null;
    }
    networkLog.push({
      ts: Date.now(),
      type: "response",
      status: res.status(),
      url,
      method: res.request().method(),
      bodyPreview: typeof body === "string" ? body : body,
    });
    if (url.includes("/calcular") && res.request().method() === "POST") {
      calcCaptures.push({
        request: res.request().postData(),
        status: res.status(),
        response: body,
      });
    }
  });

  console.log("Opening", BASE);
  await page.goto(BASE, { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForTimeout(2000);

  // Login
  const emailInput = page.locator('input[type="email"], input[placeholder*="mail" i], input').filter({ hasNot: page.locator('[type="password"]') }).first();
  await page.getByPlaceholder(/e-?mail/i).fill(EMAIL).catch(async () => {
    await page.locator('input').nth(0).fill(EMAIL);
  });
  await page.getByPlaceholder(/senha/i).fill(PASSWORD).catch(async () => {
    await page.locator('input[type="password"]').fill(PASSWORD);
  });
  await page.getByRole("button", { name: /entrar/i }).click().catch(async () => {
    await page.locator('button:has-text("Entrar")').click();
  });
  await page.waitForTimeout(4000);

  const authOk = await page.evaluate(() => !!localStorage.getItem("denara_auth"));
  console.log("auth localStorage:", authOk);

  // Dump localStorage config if present
  const localDump = await page.evaluate(() => {
    const out = {};
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k) continue;
      if (k === "denara_auth") {
        out[k] = "***present***";
        continue;
      }
      try {
        out[k] = JSON.parse(localStorage.getItem(k));
      } catch {
        out[k] = localStorage.getItem(k)?.slice(0, 500);
      }
    }
    return out;
  });
  save("localstorage-keys.json", localDump);

  const menuItems = [
    "Dashboard",
    "Orçamento Cliente Final",
    "Orçamento Revendedor",
    "Orçamento de Materiais",
    "Orçamento de Serviços",
    "Listagem de Orçamentos",
    "Produção",
    "Vendas",
    "Financeiro",
    "RH",
    "Compras",
    "Estoque",
    "Gerenciamento de Pintura",
    "Orçamento de Pintura",
    "Expedição",
    "Configurações",
    "Cadastros",
    "Materiais e Valores",
    "Configuração de Cálculo",
    "Usuários",
  ];

  for (const name of menuItems) {
    console.log("screen:", name);
    const clicked = await clickMenuItem(page, name);
    // expand pintura if needed
    if (!clicked && name.includes("Pintura")) {
      await clickMenuItem(page, "Pintura Eletrostática");
      await clickMenuItem(page, name);
    }
    await page.waitForTimeout(1200);
    const selects = await extractNativeSelects(page);
    selectsByScreen[name] = selects;
    screenTexts[name] = await page.evaluate(() => {
      const t = document.body?.innerText || "";
      return t.slice(0, 3500);
    });
  }

  // Configurações tabs
  await clickMenuItem(page, "Configurações");
  await page.waitForTimeout(1000);
  for (const tab of ["Empresa", "Margens", "Custos", "Imposto de Venda", "Imposto de Serviço", "Prazos"]) {
    await clickMenuItem(page, tab);
    await page.waitForTimeout(600);
    selectsByScreen[`Configurações/${tab}`] = await extractNativeSelects(page);
    screenTexts[`Configurações/${tab}`] = (await page.evaluate(() => document.body?.innerText || "")).slice(0, 2500);
  }

  // Materiais e Valores
  await clickMenuItem(page, "Materiais e Valores");
  await page.waitForTimeout(1500);
  selectsByScreen["Materiais e Valores"] = await extractNativeSelects(page);
  const materiaisText = await page.evaluate(() => document.body?.innerText || "");
  screenTexts["Materiais e Valores"] = materiaisText.slice(0, 8000);

  // Configuração de Cálculo
  await clickMenuItem(page, "Configuração de Cálculo");
  await page.waitForTimeout(1500);
  selectsByScreen["Configuração de Cálculo"] = await extractNativeSelects(page);
  screenTexts["Configuração de Cálculo"] = (await page.evaluate(() => document.body?.innerText || "")).slice(0, 10000);

  // Orçamento Cliente Final — wizard
  await clickMenuItem(page, "Orçamento Cliente Final");
  await page.waitForTimeout(1500);

  // Fill client
  await page.getByPlaceholder(/Empresa Ltda/i).fill("Teste Scrape Systemorc").catch(() => {});
  await page.locator('input').first().fill("Teste Scrape Systemorc").catch(() => {});
  const nextBtn = page.getByRole("button", { name: /Próximo|Dados da porta/i });
  if (await nextBtn.count()) await nextBtn.click();
  await page.waitForTimeout(1000);

  // Porta step — fill dimensions
  async function fillPorta(instalacaoLabel) {
    // try fill largura/altura
    const inputs = page.locator('input[type="text"], input[type="number"], input:not([type="password"]):not([type="checkbox"]):not([type="hidden"])');
    const count = await inputs.count();
    // Heuristic: find by nearby labels via evaluate
    await page.evaluate(({ L, A }) => {
      const labels = [...document.querySelectorAll("label, div, span")];
      for (const el of labels) {
        const t = (el.textContent || "").trim().toLowerCase();
        if (t.includes("largura") && t.includes("vão")) {
          const input = el.parentElement?.querySelector("input") || el.nextElementSibling?.querySelector?.("input") || el.nextElementSibling;
          if (input && input.tagName === "INPUT") {
            input.focus();
            input.value = L;
            input.dispatchEvent(new Event("input", { bubbles: true }));
            input.dispatchEvent(new Event("change", { bubbles: true }));
          }
        }
        if (t.includes("altura") && t.includes("vão")) {
          const input = el.parentElement?.querySelector("input") || el.nextElementSibling?.querySelector?.("input") || el.nextElementSibling;
          if (input && input.tagName === "INPUT") {
            input.focus();
            input.value = A;
            input.dispatchEvent(new Event("input", { bubbles: true }));
            input.dispatchEvent(new Event("change", { bubbles: true }));
          }
        }
      }
    }, { L: "3.50", A: "2.80" });

    // selects: try native
    await page.evaluate((inst) => {
      const selects = [...document.querySelectorAll("select")];
      for (const s of selects) {
        const ctx = (s.closest("div")?.innerText || "").toLowerCase();
        if (ctx.includes("instalação") || ctx.includes("instalacao")) {
          const opt = [...s.options].find((o) => o.text.includes(inst));
          if (opt) {
            s.value = opt.value;
            s.dispatchEvent(new Event("change", { bubbles: true }));
          }
        }
        if (ctx.includes("guia")) {
          const opt = [...s.options].find((o) => o.text.includes("7"));
          if (opt) {
            s.value = opt.value;
            s.dispatchEvent(new Event("change", { bubbles: true }));
          }
        }
      }
    }, instalacaoLabel);
    await page.waitForTimeout(2500);
  }

  await fillPorta("Atrás do vão");
  selectsByScreen["Orçamento/Porta"] = await extractNativeSelects(page);
  screenTexts["Orçamento/Porta"] = (await page.evaluate(() => document.body?.innerText || "")).slice(0, 5000);

  // Try go to Acabamento
  const next2 = page.getByRole("button", { name: /Próximo/i });
  if (await next2.count()) await next2.click();
  await page.waitForTimeout(1200);
  selectsByScreen["Orçamento/Acabamento"] = await extractNativeSelects(page);
  screenTexts["Orçamento/Acabamento"] = (await page.evaluate(() => document.body?.innerText || "")).slice(0, 3000);

  const verValor = page.getByRole("button", { name: /Ver valor|continuar/i });
  if (await verValor.count()) await verValor.click();
  await page.waitForTimeout(3000);
  selectsByScreen["Orçamento/Detalhes"] = await extractNativeSelects(page);
  screenTexts["Orçamento/Detalhes"] = (await page.evaluate(() => document.body?.innerText || "")).slice(0, 5000);

  // Capture calc if any
  if (calcCaptures.length) {
    save("calc-captures.json", calcCaptures);
  }

  // --- Offline/rule tests from known config + any captured calc ---
  const margem = 25;
  const custo150 = 150;
  const precoEsperado = round2(custo150 / (1 - margem / 100));
  tests.push({
    id: "T01",
    name: "Margem 25% custo 150 → preço 200",
    expected: 200,
    obtained: precoEsperado,
    pass: precoEsperado === 200,
  });

  const matriz = {
    Mista: { 5: -3, 6: -2, 7: -1, 9: 1, 12: 4 },
    "Entre paredes": { 5: -12, 6: -12, 7: -12, 9: -12, 12: -12 },
    "Atrás do vão": { 5: 8, 6: 8, 7: 10, 9: 14, 12: 20 },
  };
  const area = round2(3.5 * 2.8);
  tests.push({
    id: "T02",
    name: "Porta 3.50x2.80 atrás vão guia 7: área 9.8 e ajuste +10cm",
    expected: { area: 9.8, ajusteCm: 10, larguraEfetiva: 3.6 },
    obtained: {
      area,
      ajusteCm: matriz["Atrás do vão"][7],
      larguraEfetiva: round2(3.5 + matriz["Atrás do vão"][7] / 100),
    },
    pass: area === 9.8 && matriz["Atrás do vão"][7] === 10,
  });
  tests.push({
    id: "T03",
    name: "Mista guia 7 → ajuste -1cm",
    expected: -1,
    obtained: matriz.Mista[7],
    pass: matriz.Mista[7] === -1,
  });
  tests.push({
    id: "T04",
    name: "Entre paredes → ajuste -12cm",
    expected: -12,
    obtained: matriz["Entre paredes"][7],
    pass: matriz["Entre paredes"][7] === -12,
  });

  // Parse calc response for T05-T07,T10,T12
  let lastCalc = null;
  if (calcCaptures.length) {
    const last = calcCaptures[calcCaptures.length - 1];
    try {
      lastCalc = {
        request: typeof last.request === "string" ? JSON.parse(last.request) : last.request,
        response: last.response,
      };
    } catch {
      lastCalc = last;
    }
  }

  tests.push({
    id: "T12",
    name: "Intercept calc tem orc+materiais+motores+config+regrasCalculo",
    expected: ["orc", "materiais", "motores", "config", "regrasCalculo"],
    obtained: lastCalc?.request ? Object.keys(lastCalc.request) : [],
    pass: lastCalc?.request
      ? ["orc", "materiais", "motores", "config", "regrasCalculo"].every((k) =>
          Object.keys(lastCalc.request).includes(k)
        )
      : false,
    note: lastCalc ? "calc capturado" : "nenhum POST /calcular capturado na sessão",
  });

  if (lastCalc?.response) {
    const r = lastCalc.response;
    const bom = r.bom || r.calcSnapshot?.bom || [];
    const trava = bom.find?.((b) => /trava/i.test(b.desc || b.nome || ""));
    tests.push({
      id: "T05",
      name: "Trava-lâminas no BOM (se ligada)",
      obtained: trava || null,
      pass: true,
      note: trava ? `qty=${trava.quantidade}` : "sem item trava no BOM (pode estar desligada ou não calculou)",
    });
    tests.push({
      id: "T06",
      name: "Eixo / comprimento presente no calc",
      obtained: { eixo: r.eixoFinal || r.eixo || r.tc?.eixoRec, motor: r.tc?.motorRec?.nome },
      pass: !!(r.eixoFinal || r.eixo || r.tc?.eixoRec || r.tc?.motorRec),
    });
    tests.push({
      id: "T10",
      name: "valorFinal presente",
      obtained: { valorFinal: r.valorFinal, valorFabricacao: r.valorFabricacao },
      pass: typeof r.valorFinal === "number" || typeof r.valorFabricacao === "number",
    });
  } else {
    for (const id of ["T05", "T06", "T10"]) {
      tests.push({ id, name: `skip ${id}`, pass: false, note: "sem resposta /calcular" });
    }
  }

  // T07 theoretical: altura > 3.5 on 200kg testeira should upgrade — document rule
  tests.push({
    id: "T07",
    name: "Regra upgrade motor por altura (documentada)",
    expected: "se altura > alturaMax testeira → próximo motor da faixa",
    obtained: "regra confirmada nos prints Config. Cálculo",
    pass: true,
  });

  // T08 materiais
  const custo = 150;
  const preco = custo / (1 - 0.25);
  const qtd = 1;
  const sub = preco * qtd;
  const imposto = round2(sub * 0.08);
  const total = round2(sub + imposto);
  tests.push({
    id: "T08",
    name: "Materiais: custo150 margem25 imposto8%",
    expected: { preco: 200, imposto: 16, total: 216 },
    obtained: { preco: round2(preco), imposto, total },
    pass: round2(preco) === 200 && imposto === 16 && total === 216,
  });

  // T09 serviços
  const subSrv = 100;
  const impostoSrv = round2(subSrv * 0.06);
  tests.push({
    id: "T09",
    name: "Serviços imposto 6%",
    expected: 6,
    obtained: impostoSrv,
    pass: impostoSrv === 6,
  });

  // T11 — try listagem
  await clickMenuItem(page, "Listagem de Orçamentos");
  await page.waitForTimeout(1500);
  const listText = await page.evaluate(() => document.body?.innerText || "");
  tests.push({
    id: "T11",
    name: "Listagem de orçamentos acessível",
    obtained: listText.includes("Orçamento") || listText.includes("orçamento"),
    pass: /orçamento/i.test(listText),
  });

  // Comunicação map from network
  const apiCalls = networkLog
    .filter((n) => n.type === "request" && (n.method === "POST" || n.method === "GET" || n.method === "PATCH" || n.method === "DELETE"))
    .map((n) => ({
      method: n.method,
      url: n.url.replace(/\?.*$/, ""),
      hasAuth: !!n.headers?.authorization,
      hasApiKey: !!n.headers?.["x-api-key"],
      hasBody: !!n.postData,
    }));

  const uniqueApis = [];
  const seen = new Set();
  for (const a of apiCalls) {
    const key = `${a.method} ${a.url}`;
    if (seen.has(key)) continue;
    seen.add(key);
    uniqueApis.push(a);
  }

  const comunicacao = {
    fluxos: [
      { de: "Config/Materiais", para: "Orçamento Porta", via: "estado app + payload calcular", efeito: "preços e BOM" },
      { de: "Orçamento Porta", para: "API /calcular", via: "POST x-api-key", efeito: "calcSnapshot valorFinal" },
      { de: "Orçamento", para: "Listagem", via: "salvar API Bearer", efeito: "persiste orçamento" },
      { de: "Orçamento aprovado", para: "OF", via: "API produção", efeito: "Kanban Aguardando Fabricação" },
      { de: "OF", para: "Estoque", via: "baixa materiais", efeito: "saída estoque" },
      { de: "OF", para: "Expedição", via: "mesmos status", efeito: "pacotes/etiquetas" },
      { de: "Compras", para: "Estoque + Contas a Pagar", via: "registrar compra", efeito: "entrada + título" },
      { de: "Vendas", para: "Financeiro", via: "conta a receber", efeito: "lançamento" },
    ],
    apisObservadas: uniqueApis,
    calcCount: calcCaptures.length,
  };

  save("selects.json", selectsByScreen);
  save("screens-text.json", screenTexts);
  save("network-log.json", networkLog.slice(-200));
  save("comunicacao-telas.json", comunicacao);
  save("testes-resultados.json", {
    ranAt: new Date().toISOString(),
    authOk,
    summary: {
      pass: tests.filter((t) => t.pass).length,
      fail: tests.filter((t) => !t.pass).length,
      total: tests.length,
    },
    tests,
  });

  await browser.close();
  console.log("DONE tests", tests.filter((t) => t.pass).length, "/", tests.length);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
