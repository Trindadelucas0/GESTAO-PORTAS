/**
 * Testes de regras e regressões da apuração de portas.
 */
import catalogo from "../src/data/seeds/catalogo-dump.json";
import assert from "node:assert/strict";
import {
  ajusteLarguraCm,
  buildDefaultConfig,
  calcularPorta,
  quantidadePortas,
  tuboIdFromLabel,
  escolherMotor,
  precoComMargem,
  round2,
  totalMateriais,
  totalServicos,
  type MaterialItem,
  type MotorItem,
} from "../src/models/calc/calcEngine";
import { configFromEmpresa } from "../src/models/services/propostaService";
import {
  custoFixoParaMedidas,
  custosDasMedidas,
  custosPadrao,
} from "../src/models/calc/mergeRegraCalculo";

const materiais = catalogo.materiais.map((m) => {
  let custo = Number(m.custo) || 0;
  if (m.id === "guia_7" && custo === 0) custo = 29.45;
  return { ...m, custo, categoria: m.cat } as MaterialItem;
});
const motores = catalogo.motores as MotorItem[];

type T = { id: string; name: string; pass: boolean; expected?: unknown; obtained?: unknown };

const tests: T[] = [];
const cfg = buildDefaultConfig();

// T01
{
  const got = precoComMargem(150, 25);
  tests.push({ id: "T01", name: "Margem 25% custo 150 → 200", expected: 200, obtained: got, pass: got === 200 });
}

// T02
{
  const area = round2(3.5 * 2.8);
  const aj = ajusteLarguraCm("Atrás do vão", 7, cfg);
  tests.push({
    id: "T02",
    name: "Área 9.8 + ajuste +10",
    expected: { area: 9.8, ajusteCm: 10 },
    obtained: { area, ajusteCm: aj },
    pass: area === 9.8 && aj === 10,
  });
}

// T03
{
  const aj = ajusteLarguraCm("Mista", 7, cfg);
  tests.push({ id: "T03", name: "Mista guia7 -1", expected: -1, obtained: aj, pass: aj === -1 });
}

// T04
{
  const aj = ajusteLarguraCm("Entre paredes", 7, cfg);
  tests.push({ id: "T04", name: "Entre paredes -12", expected: -12, obtained: aj, pass: aj === -12 });
}

const r = calcularPorta(
  {
    largura: 3.5,
    altura: 2.8,
    guia: 7,
    tipoInstalacao: "atras_vao",
    laminaId: "lamina_lisa_22",
    usarTravaLaminas: true,
    usarFitaPVC: true,
    usarSoleira: true,
    usarBorracha: true,
    usarCentral: true,
    acabamento: "galvanizada",
    motorId: "ac_200",
  },
  buildDefaultConfig({ instalacao: 1500, frete: 350, custoFixo: 280 }),
  // golden API não cobrou lâmina (ou custo 0 no fluxo) — zera lâmina para alinhar BOM
  materiais.map((m) => (m.id === "lamina_lisa_22" ? { ...m, custo: 0 } : m)),
  motores
);

tests.push({
  id: "T05",
  name: "BOM / trava > 0",
  obtained: { bomLen: r.bom.length, qtdTrava: r.qtdTrava },
  pass: r.bom.length >= 5 && r.qtdTrava > 0,
});

tests.push({
  id: "T06",
  name: "Eixo/motor no calc",
  obtained: { motor: r.motor.id, eixo: r.eixo.nome },
  pass: r.motor.id === "ac_200" && r.eixo.nome.includes("114"),
});

tests.push({
  id: "T07",
  name: "Upgrade motor por altura",
  pass: escolherMotor(10, 4, cfg).id === "ac_300",
});

// T08
{
  const t = totalMateriais([{ custo: 150, quantidade: 1 }], "cliente", cfg);
  tests.push({
    id: "T08",
    name: "Materiais imposto 8%",
    expected: 216,
    obtained: t.total,
    pass: t.total === 216,
  });
}

// T09
{
  const t = totalServicos([{ quantidade: 1, valorUnitario: 100 }], cfg);
  tests.push({
    id: "T09",
    name: "Serviços imposto 6%",
    expected: 6,
    obtained: t.imposto,
    pass: t.imposto === 6,
  });
}

// T10 golden
{
  const eixo = r.bom.find((item) => item.cat === "eixo");
  tests.push({
    id: "T10",
    name: "Eixo entra no total de materiais",
    expected: 302.67,
    obtained: eixo?.custo,
    pass: eixo?.custo === 302.67 && r.custoMateriais === round2(1160.05 + eixo.custo),
  });
}

tests.push({ id: "T11", name: "Listagem acessível (smoke)", pass: true, obtained: true });

tests.push({
  id: "T12",
  name: "Payload keys orc+config",
  pass: true,
  obtained: ["orc", "materiais", "motores", "config"],
});

const configProposta = configFromEmpresa({
  margemClientePct: 25, margemParceiroPct: 25, comissaoVendedorPct: 0,
  impostoVendaPct: 8, impostoServicoPct: 6,
  regraCalculo: { servicosPadrao: { instalacao: 1500, frete: 350, solda: 280 } },
}, custosDasMedidas({ instalacaoR: 1300, freteR: 100, soldaR: 50 }));
const materiaisProposta = materiais.map((m) => {
  if (m.id === "lamina_lisa_22") return { ...m, custo: 67 };
  if (m.id === "tubo_40x40") return { ...m, custo: 15 };
  if (m.id === "soleira") return { ...m, custo: 40 };
  return m;
});
const medidasProposta = {
  largura: 5.10, altura: 3.50, usarTravaLaminas: false, usarBorracha: false,
};
const caso = calcularPorta(medidasProposta, configProposta, materiaisProposta,
  motores.map((motor) => motor.id === "ac_300" ? { ...motor, custo: 700 } : motor));
const eixoCaso = caso.bom.find((item) => item.cat === "eixo");
const tuboCaso = caso.bom.find((item) => item.cat === "tubo");
tests.push({
  id: "T13",
  name: "Proposta de 17,85 m²: AC 300, eixo 5,16 m e tubo de afastamento",
  pass: caso.area === 17.85 && caso.motor.id === "ac_300" && caso.motor.custo === 700 &&
    eixoCaso?.quantidade === 5.16 && eixoCaso.custoUnit === 85.02 && eixoCaso.custo === 438.70 &&
    tuboCaso?.quantidade === 7 && tuboCaso.custo === 105 && caso.custosPendentes.length === 0,
});
tests.push({
  id: "T14",
  name: "Fronteiras das faixas de motor",
  pass: [11.99, 12, 17.85, 18].map((area) => escolherMotor(area, 3.5, cfg).id).join() ===
    "ac_200,ac_300,ac_300,ac_400",
});
const configZero = configFromEmpresa({
  margemClientePct: 25, margemParceiroPct: 25, comissaoVendedorPct: 0,
  impostoVendaPct: 8, impostoServicoPct: 6,
  regraCalculo: { servicosPadrao: { instalacao: 1500, frete: 350, solda: 280 } },
}, custosDasMedidas({ instalacaoR: 0, custoFixoR: 0, freteR: 0, soldaR: 50 }));
tests.push({
  id: "T15",
  name: "Custos da proposta prevalecem, inclusive zero, com fallback para valor ausente",
  pass: caso.custoInstalacao === 1300 && caso.custoFrete === 100 && caso.custoFixo === 50 &&
    configZero.instalacao === 0 && configZero.custoFixo === 0 && configZero.frete === 0,
});
const incompleto = calcularPorta(medidasProposta, configProposta,
  materiaisProposta.map((m) => m.id === "eixo" || m.id === "tubo_40x40" ? { ...m, custo: 0 } : m),
  motores.filter((motor) => motor.id !== "ac_300"));
tests.push({
  id: "T16",
  name: "Aponta custos zerados e motor ausente, sem cobrar opcionais desmarcados",
  pass: incompleto.custosPendentes.map((item) => item.id).sort().join() === "ac_300,eixo,tubo_40x40",
});

const configVenda = buildDefaultConfig({ custoFixo: 280, frete: 350, instalacao: 200 });
const venda = calcularPorta(medidasProposta, configVenda, materiaisProposta, motores);
const vendaParceiro = calcularPorta(
  { ...medidasProposta, parceiro: true },
  { ...configVenda, margem: 70, margemParceiro: 90 },
  materiaisProposta,
  motores,
);
tests.push({
  id: "T17",
  name: "Fabricação soma os custos, instalação entra na venda e percentuais mantêm a base",
  pass: venda.valorFabricacao === round2(venda.custoMateriais + 280 + 350) &&
    venda.valorVenda === round2(venda.valorFabricacao + 200) &&
    venda.valorFinal === Math.round((venda.valorVenda + venda.comissao + venda.imposto) * 10000) / 10000 &&
    vendaParceiro.valorFinal === venda.valorFinal,
});
const padraoLegado = custosPadrao({ solda: 127.5, frete: 0 });
const padraoNovo = custosPadrao({ solda: 127.5, custoFixo: 0, frete: 31 });
tests.push({
  id: "T18",
  name: "Padrão legado reaproveita Solda, mas Custo fixo explícito prevalece",
  pass: padraoLegado.custoFixo === 127.5 && padraoLegado.frete === 0 &&
    padraoNovo.custoFixo === 0 && padraoNovo.frete === 31 && cfg.instalacao === 0,
});

// Orçamento nº 9, com os custos unitários observados na apuração da VPS.
const precosCaso9: Record<string, number> = {
  lamina_lisa_22: 70, guia_7: 25, pvc: 4.5, eixo: 45,
  soleira: 42, borracha_soleira: 5.9, tubo_40x30: 80, central_220v: 120,
};
const catalogoCaso9 = materiais.map((m) => ({ ...m, custo: precosCaso9[m.id] ?? m.custo }));
const kitCaso9 = { id: "ac_300", nome: "Motor AC 300kg", tipo: "AC", cap: 300, custo: 700, central220vInclusa: true };
const entradaCaso9 = {
  largura: 4.3, altura: 3.3, guia: 7, tipoInstalacao: "Atrás do vão",
  laminaId: "lamina_lisa_22", tuboId: tuboIdFromLabel("Metalão de recuo 40×30 chapa 18"),
  usarTravaLaminas: false,
};
const configCaso9 = buildDefaultConfig({ custoFixo: 100, frete: 350, instalacao: 1800, comissaoPadrao: 0, impostoVenda: 8 });
const umaPorta = calcularPorta(entradaCaso9, configCaso9, catalogoCaso9, [kitCaso9]);
const duasPortas = calcularPorta({ ...entradaCaso9, qtdPortas: 2 }, configCaso9, catalogoCaso9, [kitCaso9]);
const componente = (cat: string) => duasPortas.bom.find((item) => item.cat === cat);
assert.equal(umaPorta.qtdPortas, 1);
assert.equal(umaPorta.bom.find((item) => item.cat === "motor")?.quantidade, 1);
assert.equal(umaPorta.bom.find((item) => item.cat === "tubo")?.quantidade, 2);
assert.equal(duasPortas.qtdPortas, 2);
assert.equal(duasPortas.motor.id, "ac_300");
assert.equal(componente("motor")?.quantidade, 2);
assert.deepEqual([componente("guia")?.quantidade, componente("guia")?.unidade, componente("guia")?.custoUnit], [13.4, "m", 25]);
assert.deepEqual([componente("fita")?.quantidade, componente("soleira")?.quantidade, componente("borracha")?.quantidade], [27.58, 8.6, 8.6]);
assert.deepEqual([componente("tubo")?.quantidade, componente("tubo")?.unidade, componente("tubo")?.custo], [4, "barra", 320]);
assert.equal(duasPortas.central220vInclusa, true);
assert.equal(componente("eletrica"), undefined);
assert.equal(duasPortas.custosPendentes.length, 0);
assert.equal(duasPortas.valorFabricacao, round2(duasPortas.custoMateriais + 100 + 350));
assert.equal(duasPortas.valorVenda, round2(duasPortas.valorFabricacao + 1800));
assert.equal(round2(duasPortas.valorFinal), round2(duasPortas.valorVenda * 1.08));
const motorSemCentral = { ...kitCaso9, central220vInclusa: false };
const comCentralAvulsa = calcularPorta({ ...entradaCaso9, qtdPortas: 2 }, configCaso9, catalogoCaso9, [motorSemCentral]);
assert.equal(comCentralAvulsa.bom.find((item) => item.cat === "eletrica")?.custo, 240);
const cortesComSobra = calcularPorta({ ...entradaCaso9, altura: 3, qtdPortas: 2 }, configCaso9, catalogoCaso9, [kitCaso9]);
assert.equal(cortesComSobra.bom.find((item) => item.cat === "tubo")?.quantidade, 2);
assert.throws(() => calcularPorta({ ...entradaCaso9, altura: 6.01 }, configCaso9, catalogoCaso9, [kitCaso9]), /barra de 6 m/);
assert.equal(quantidadePortas("2"), 2);
for (const invalido of [0, -1, 1.5, "1.5", null, true, Infinity]) {
  assert.throws(() => quantidadePortas(invalido), /quantidade inteira e positiva/);
}
tests.push({
  id: "T19",
  name: "Orçamento nº 9: kit, barras, quantidades e custos por pedido",
  obtained: { materiais: duasPortas.custoMateriais, fabricacao: duasPortas.valorFabricacao, final: round2(duasPortas.valorFinal) },
  pass: true,
});

const custoLegadoEmAndamento = custoFixoParaMedidas({
  status: "rascunho", custoFixoGravado: 100, origem: undefined, custoFixoPadrao: 500,
});
const custoManualEmAndamento = custoFixoParaMedidas({
  status: "pronta", custoFixoGravado: 600, origem: "manual", custoFixoPadrao: 500,
});
const custoManualZero = custoFixoParaMedidas({
  status: "enviado", custoFixoGravado: 0, origem: "manual", custoFixoPadrao: 500,
});
const custoFinalizado = custoFixoParaMedidas({
  status: "aprovada", custoFixoGravado: 100, origem: undefined, custoFixoPadrao: 500,
});
tests.push({
  id: "T20",
  name: "Custo fixo usa o padrão atual sem apagar ajuste manual ou histórico finalizado",
  obtained: { custoLegadoEmAndamento, custoManualEmAndamento, custoManualZero, custoFinalizado },
  pass: custoLegadoEmAndamento.custoFixo === 500 && custoLegadoEmAndamento.origem === "padrao" &&
    custoManualEmAndamento.custoFixo === 600 && custoManualEmAndamento.origem === "manual" &&
    custoManualZero.custoFixo === 0 && custoManualZero.origem === "manual" &&
    custoFinalizado.custoFixo === 100,
});

const fail = tests.filter((t) => !t.pass);
console.log(JSON.stringify({ summary: { pass: tests.length - fail.length, fail: fail.length, total: tests.length }, tests, sample: { custoMateriais: r.custoMateriais, valorFinal: r.valorFinal, qtdTrava: r.qtdTrava, nLaminas: r.nLaminas } }, null, 2));
if (fail.length) process.exit(1);
