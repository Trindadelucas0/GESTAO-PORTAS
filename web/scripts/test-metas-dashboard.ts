import assert from "node:assert/strict";
import { buildMetasDashboard, inclusiveEnd, type MetaSource } from "../src/models/services/metasDashboard";

const metas: MetaSource[] = [
  {
    id: "ativa",
    titulo: "Meta ativa",
    periodo: "Nov/2026",
    valorMeta: 1_000,
    tipo: "vendas",
    inicio: new Date("2026-11-01T00:00:00.000Z"),
    fim: new Date("2026-11-30T00:00:00.000Z"),
  },
  {
    id: "sobreposta",
    titulo: "Meta sobreposta",
    periodo: "Nov/2026",
    valorMeta: 2_000,
    tipo: "vendas",
    inicio: new Date("2026-11-01T00:00:00.000Z"),
    fim: new Date("2026-11-30T00:00:00.000Z"),
  },
  {
    id: "atingida",
    titulo: "Meta atingida",
    periodo: "Set/2026",
    valorMeta: 100,
    tipo: "vendas",
    inicio: new Date("2026-09-01T00:00:00.000Z"),
    fim: new Date("2026-09-30T00:00:00.000Z"),
  },
  {
    id: "encerrada",
    titulo: "Meta encerrada",
    periodo: "Out/2026",
    valorMeta: 500,
    tipo: "vendas",
    inicio: new Date("2026-10-01T00:00:00.000Z"),
    fim: new Date("2026-10-31T00:00:00.000Z"),
  },
  {
    id: "agendada",
    titulo: "Meta agendada",
    periodo: "Dez/2026",
    valorMeta: 800,
    tipo: "vendas",
    inicio: new Date("2026-12-01T00:00:00.000Z"),
    fim: new Date("2026-12-31T00:00:00.000Z"),
  },
];

const vendas = [
  { createdAt: new Date("2026-11-05T12:00:00.000Z"), valor: 400 },
  { createdAt: new Date("2026-09-20T12:00:00.000Z"), valor: 120 },
  { createdAt: new Date("2026-10-31T23:59:59.000Z"), valor: 200 },
];

const now = new Date("2026-11-15T12:00:00.000Z");
const dashboard = buildMetasDashboard(metas, vendas, undefined, now);

assert.equal(dashboard.metaSelecionada?.id, "ativa");
assert.equal(dashboard.metas.find((meta) => meta.id === "ativa")?.status, "em_andamento");
assert.equal(dashboard.metas.find((meta) => meta.id === "sobreposta")?.realizado, 400);
assert.equal(dashboard.metas.find((meta) => meta.id === "atingida")?.status, "atingida");
assert.equal(dashboard.metas.find((meta) => meta.id === "encerrada")?.status, "encerrada");
assert.equal(dashboard.metas.find((meta) => meta.id === "encerrada")?.realizado, 200);
assert.equal(dashboard.metas.find((meta) => meta.id === "agendada")?.status, "agendada");
assert.equal(dashboard.metas.find((meta) => meta.id === "ativa")?.diasRestantes, 16);
assert.equal(dashboard.metas.find((meta) => meta.id === "ativa")?.projecaoFinal, 800);
assert.ok(dashboard.evolucao.some((point) => point.realizado === null));
assert.equal(inclusiveEnd(new Date("2026-10-31T00:00:00.000Z")).toISOString(), "2026-10-31T23:59:59.999Z");

const selected = buildMetasDashboard(metas, vendas, "encerrada", now);
assert.equal(selected.metaSelecionada?.id, "encerrada");
assert.equal(selected.evolucao.at(-1)?.realizado, 200);

const empty = buildMetasDashboard([], [], undefined, now);
assert.equal(empty.resumo.quantidade, 0);
assert.equal(empty.metaSelecionada, null);
assert.deepEqual(empty.evolucao, []);

console.log("Dashboard de metas validado com sucesso.");
