import { writeFileSync } from "fs";
import { credenciaisAdmin } from "./loadEnv";

const base = process.env.SMOKE_BASE || "http://localhost:3000";
let cookie = "";

async function req(path: string, init: RequestInit = {}) {
  const headers = new Headers(init.headers || {});
  if (cookie) headers.set("cookie", cookie);
  const res = await fetch(base + path, { ...init, headers, redirect: "manual" });
  const set = res.headers.getSetCookie?.() || [];
  for (const c of set) {
    const part = c.split(";")[0];
    cookie = cookie ? `${cookie}; ${part}` : part;
  }
  const sc = res.headers.get("set-cookie");
  if (sc) {
    const part = sc.split(";")[0];
    if (!cookie.includes(part)) cookie = cookie ? `${cookie}; ${part}` : part;
  }
  return res;
}

async function main() {
  const admin = credenciaisAdmin();
  const login = await req("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: admin.email, password: admin.password }),
  });
  if (!login.ok) throw new Error(`login ${login.status}`);

  for (const p of [
    "/dashboard",
    "/propostas",
    "/gestao",
    "/producao",
    "/rh",
    "/financeiro/metas",
    "/pintura",
    "/estoque",
    "/cadastros/clientes",
  ]) {
    const r = await req(p);
    if (r.status >= 400) throw new Error(`page ${p} ${r.status}`);
    console.log("ok", p);
  }

  const cli = await (await req("/api/clientes", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ nome: "Cliente Smoke", telefone: "11999990000", cidade: "SP" }),
  })).json();

  const prop = await (await req("/api/propostas", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      tipo: "peca_completa",
      clienteId: cli.id,
      clienteNome: cli.nome,
      dados: {
        medidas: {
          largura: 3.5,
          altura: 2.8,
          posicaoEixo: "Escondido (porta sobe)",
          tipoInstalacao: "Atrás do vão",
          guia: 7,
          qtdPortas: 1,
          ladoMotor: "Direito",
          lamina: "Lisa Ch.20",
          instalacao: 1500,
          frete: 350,
          solda: 280,
          kitTesteira: "200kg—32cm",
          eixo: '4,5"/114',
        },
        acabamento: { acabamento: "Galvanizada natural", travaLaminas: true },
        parceiro: false,
      },
    }),
  })).json();

  const calc = await (await req(`/api/propostas/${prop.id}/calcular`, { method: "POST" })).json();
  console.log("calc", calc.proposta?.valorFinal ?? calc.valorFinal);

  const pdf = await req(`/api/propostas/${prop.id}/pdf`);
  writeFileSync("smoke.pdf", Buffer.from(await pdf.arrayBuffer()));
  const xls = await req("/api/propostas/export");
  writeFileSync("smoke.xlsx", Buffer.from(await xls.arrayBuffer()));

  await req(`/api/propostas/${prop.id}/aprovar`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ gerarOf: true }),
  });

  await req("/api/rh", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "funcionario", nome: "Joao Smoke", cargo: "Soldador", salario: 3000 }),
  });
  await req("/api/rh", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "folha", competencia: "2026-07", tipo: "Mensal" }),
  });
  await req("/api/financeiro/extras", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      action: "meta",
      titulo: "Meta smoke",
      periodo: "Jul",
      valorMeta: 10000,
      inicio: "2026-07-01",
      fim: "2026-07-31",
    }),
  });

  console.log("SMOKE_OK");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
