/**
 * Scraping focado nos gaps: Config Geral, Config Cálculo, Cadastros forms,
 * Nova venda, Novo funcionário, Contas a Pagar, dump catálogo API.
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

if (!EMAIL || !PASSWORD) {
  console.error("Need DENARA_EMAIL / DENARA_PASSWORD");
  process.exit(1);
}

fs.mkdirSync(OUT, { recursive: true });

async function bodyText(page) {
  return page.evaluate(() => (document.body?.innerText || "").slice(0, 12000));
}

async function clickExact(page, text) {
  const loc = page.getByText(text, { exact: true });
  const n = await loc.count();
  if (!n) return false;
  await loc.first().click({ timeout: 5000 }).catch(() => {});
  await page.waitForTimeout(900);
  return true;
}

async function openSidebar(page, label) {
  // Prefer sidebar click by role/navigation area
  const clicked = await page.evaluate((label) => {
    const nodes = [...document.querySelectorAll("button, a, div, span, li")];
    const el = nodes.find((n) => (n.textContent || "").trim() === label && n.getBoundingClientRect().width > 0);
    if (el) {
      el.click();
      return true;
    }
    return false;
  }, label);
  await page.waitForTimeout(1000);
  return clicked;
}

async function main() {
  const gaps = { capturedAt: new Date().toISOString(), screens: {}, forms: {}, catalog: null, notes: [] };
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 960 } });

  await page.goto("https://denarasistemas.com/", { waitUntil: "domcontentloaded", timeout: 60000 });
  await page.waitForTimeout(1500);
  await page.getByPlaceholder(/e-?mail/i).fill(EMAIL).catch(async () => page.locator("input").nth(0).fill(EMAIL));
  await page.locator('input[type="password"]').fill(PASSWORD);
  await page.getByRole("button", { name: /entrar/i }).click();
  await page.waitForTimeout(4000);

  // Dump catalog via token
  const authRaw = await page.evaluate(() => localStorage.getItem("denara_auth"));
  const catalog = await page.evaluate(async ({ API, authRaw }) => {
    let token;
    try {
      const a = JSON.parse(authRaw);
      token = a.token || a.accessToken || a.jwt || a;
      if (typeof token === "object") token = token.token;
    } catch {
      token = authRaw;
    }
    const r = await fetch(API + "/catalogo", { headers: { Authorization: "Bearer " + token } });
    const data = await r.json();
    const materiais = Array.isArray(data.materiais) ? data.materiais : data.materiais?.items || [];
    const motores = Array.isArray(data.motores) ? data.motores : data.motores?.items || [];
    return {
      status: r.status,
      keys: Object.keys(data || {}),
      materiaisCount: materiais.length,
      motoresCount: motores.length,
      materiais: materiais.map((m) => ({
        id: m.id,
        nome: m.nome,
        cat: m.cat || m.categoria,
        unidade: m.unidade || m.un,
        custo: m.custo,
      })),
      motores: motores.map((m) => ({
        id: m.id,
        nome: m.nome,
        tipo: m.tipo,
        cap: m.cap,
        custo: m.custo,
      })),
      config_empresa: data.config_empresa || null,
      config_custos: data.config_custos || null,
      config_calculo: data.config_calculo || data.regrasCalculo || null,
    };
  }, { API, authRaw });
  gaps.catalog = catalog;
  fs.writeFileSync(path.join(OUT, "catalogo-dump.json"), JSON.stringify(catalog, null, 2));
  console.log("catalog", catalog.materiaisCount, catalog.motoresCount);

  // --- Configurações Gerais ---
  await openSidebar(page, "Configurações");
  await clickExact(page, "Configurações Gerais");
  await page.waitForTimeout(800);
  for (const tab of ["Empresa", "Margens", "Custos", "Imposto de Venda", "Imposto de Serviço", "Prazos"]) {
    await clickExact(page, tab);
    await page.waitForTimeout(600);
    gaps.screens[`ConfigGerais/${tab}`] = await bodyText(page);
    console.log("tab", tab);
  }

  // --- Configuração de Cálculo ---
  await openSidebar(page, "Configurações");
  await clickExact(page, "Configuração de Cálculo");
  await page.waitForTimeout(1500);
  const calcText = await bodyText(page);
  gaps.screens["Configuração de Cálculo"] = calcText;
  if (!/Motor recomendado|Eixo recomendado|trava/i.test(calcText)) {
    gaps.notes.push("Configuração de Cálculo pode não ter aberto — texto sem 'Motor recomendado'");
  }
  console.log("config calc len", calcText.length, /Motor recomendado/i.test(calcText));

  // --- Materiais e Motores names ---
  await openSidebar(page, "Configurações");
  await clickExact(page, "Materiais e Valores");
  await page.waitForTimeout(1200);
  gaps.screens["Materiais e Valores"] = await bodyText(page);
  await clickExact(page, "Motores");
  await page.waitForTimeout(800);
  gaps.screens["Materiais e Valores/Motores"] = await bodyText(page);

  // --- Cadastros: each tab + novo ---
  await openSidebar(page, "Cadastros");
  await page.waitForTimeout(800);
  gaps.screens["Cadastros"] = await bodyText(page);
  for (const tab of ["Clientes", "Fornecedores", "Produtos", "Serviços", "Transportadoras"]) {
    await clickExact(page, tab);
    await page.waitForTimeout(500);
    const novo = page.getByRole("button", { name: /Novo/i }).first();
    if (await novo.count()) {
      await novo.click().catch(() => {});
      await page.waitForTimeout(700);
      gaps.forms[`Cadastros/${tab}/novo`] = {
        text: await bodyText(page),
        inputs: await page.evaluate(() =>
          [...document.querySelectorAll("input, select, textarea")].map((el) => ({
            tag: el.tagName,
            type: el.type || "",
            placeholder: el.placeholder || "",
            name: el.name || "",
            label: el.labels?.[0]?.textContent?.trim() || el.getAttribute("aria-label") || "",
            options: el.tagName === "SELECT" ? [...el.options].map((o) => o.textContent.trim()) : undefined,
          }))
        ),
      };
      await page.keyboard.press("Escape").catch(() => {});
      const cancel = page.getByRole("button", { name: /Cancelar|Fechar|Voltar/i });
      if (await cancel.count()) await cancel.first().click().catch(() => {});
      await page.waitForTimeout(400);
    }
    console.log("cadastro", tab);
  }

  // --- Nova venda ---
  await openSidebar(page, "Vendas");
  await clickExact(page, "Vendas");
  await page.waitForTimeout(800);
  const novaVenda = page.getByRole("button", { name: /Nova venda/i });
  if (await novaVenda.count()) {
    await novaVenda.click();
    await page.waitForTimeout(800);
    gaps.forms["Vendas/Nova venda"] = {
      text: (await bodyText(page)).slice(0, 4000),
      inputs: await page.evaluate(() =>
        [...document.querySelectorAll("input, select, textarea")].map((el) => ({
          tag: el.tagName,
          type: el.type || "",
          placeholder: el.placeholder || "",
          label: el.labels?.[0]?.textContent?.trim() || "",
          options: el.tagName === "SELECT" ? [...el.options].map((o) => o.textContent.trim()) : undefined,
        }))
      ),
    };
    await page.keyboard.press("Escape");
  }

  // --- Novo funcionário ---
  await openSidebar(page, "RH");
  await page.waitForTimeout(800);
  const novoFunc = page.getByRole("button", { name: /Novo funcionário/i });
  if (await novoFunc.count()) {
    await novoFunc.click();
    await page.waitForTimeout(800);
    gaps.forms["RH/Novo funcionário"] = {
      text: (await bodyText(page)).slice(0, 4000),
      inputs: await page.evaluate(() =>
        [...document.querySelectorAll("input, select, textarea")].map((el) => ({
          tag: el.tagName,
          type: el.type || "",
          placeholder: el.placeholder || "",
          label: el.labels?.[0]?.textContent?.trim() || "",
          options: el.tagName === "SELECT" ? [...el.options].map((o) => o.textContent.trim()) : undefined,
        }))
      ),
    };
    await page.keyboard.press("Escape");
  }

  // --- Contas a Pagar ---
  await openSidebar(page, "Financeiro");
  await page.waitForTimeout(600);
  await clickExact(page, "Contas a Pagar");
  await page.waitForTimeout(800);
  gaps.screens["Financeiro/Contas a Pagar"] = await bodyText(page);

  // --- Usuários ---
  await openSidebar(page, "Configurações");
  await clickExact(page, "Usuários");
  await page.waitForTimeout(1000);
  gaps.screens["Usuários"] = await bodyText(page);

  // --- Orçamento Cliente Final wizard (force) ---
  await openSidebar(page, "Orçamento Cliente Final");
  await page.waitForTimeout(1500);
  // click Nova Porta if on dashboard
  const novaPorta = page.getByRole("button", { name: /Nova Porta|Cliente Final|Próximo/i });
  gaps.screens["Orçamento/entrada"] = await bodyText(page);
  // try fill client and walk steps
  await page.getByPlaceholder(/Empresa Ltda|Razão/i).fill("Gap Test Cliente").catch(() => {});
  const prox = page.getByRole("button", { name: /Próximo/i });
  if (await prox.count()) {
    await prox.first().click();
    await page.waitForTimeout(1000);
    gaps.screens["Orçamento/Porta"] = await bodyText(page);
    gaps.forms["Orçamento/Porta/inputs"] = await page.evaluate(() =>
      [...document.querySelectorAll("input, select, textarea, button")].slice(0, 80).map((el) => ({
        tag: el.tagName,
        type: el.type || "",
        text: (el.textContent || "").trim().slice(0, 60),
        placeholder: el.placeholder || "",
        options: el.tagName === "SELECT" ? [...el.options].map((o) => o.textContent.trim()) : undefined,
      }))
    );
  }

  fs.writeFileSync(path.join(OUT, "gaps-fill.json"), JSON.stringify(gaps, null, 2));
  console.log("notes", gaps.notes);
  console.log("forms", Object.keys(gaps.forms));
  console.log("screens", Object.keys(gaps.screens));
  await browser.close();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
