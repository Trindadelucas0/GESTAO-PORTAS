import assert from "node:assert/strict";
import { dreGrupoAceitaTipo, linhasExportacaoDre, montarDre } from "../src/lib/dre";

const dre = montarDre([
  { valor: 100_000, tipo: "receber", categoriaNome: "Vendas", grupoDre: "receita_bruta" },
  { valor: 8_000, tipo: "pagar", categoriaNome: "Impostos", grupoDre: "deducoes_receita" },
  { valor: 2_000, tipo: "pagar", categoriaNome: "Devoluções", grupoDre: "deducoes_receita" },
  { valor: 40_000, tipo: "pagar", categoriaNome: "Fornecedores", grupoDre: "cmv" },
  { valor: 1_000, tipo: "pagar", categoriaNome: "Banco", grupoDre: "despesas_financeiras" },
  { valor: 12_000, tipo: "pagar", categoriaNome: "Folha", grupoDre: "despesas_pessoal" },
  { valor: 3_000, tipo: "pagar", categoriaNome: "Comissão", grupoDre: "despesas_vendas" },
  { valor: 4_000, tipo: "pagar", categoriaNome: "Aluguel", grupoDre: "despesas_administrativas" },
  { valor: 500, tipo: "receber", categoriaNome: "Rendimento", grupoDre: "outras_receitas_operacionais" },
  { valor: 2_500, tipo: "pagar", categoriaNome: "IR e CSLL", grupoDre: "ir_csll" },
  { valor: 30_000, tipo: "receber", categoriaNome: "Empréstimo", grupoDre: "fora_dre" },
  { valor: 700, tipo: "pagar", categoriaNome: "Outra saída", grupoDre: null },
]);

assert.equal(dre.receitaBruta, 100_000);
assert.equal(dre.deducoesReceita, 10_000);
assert.equal(dre.receitaLiquida, 90_000);
assert.equal(dre.cmv, 40_000);
assert.equal(dre.lucroBruto, 50_000);
assert.equal(dre.despesasOperacionais, 20_000);
assert.equal(dre.resultadoOperacional, 30_500);
assert.equal(dre.resultadoAntesIrCsll, 30_500);
assert.equal(dre.resultadoLiquido, 28_000);
assert.equal(dre.totalForaDre, 30_000);
assert.equal(dre.totalNaoClassificado, 700);
assert.equal(dre.naoClassificados[0]?.nome, "Outra saída");

const linhas = linhasExportacaoDre(dre);
assert.equal(linhas.at(-1)?.Descricao, "= Lucro ou prejuízo líquido do exercício");
assert.equal(linhas.at(-1)?.Valor, 28_000);
assert.equal(linhas.find((linha) => linha.Descricao === "(-) Deduções da receita bruta")?.Valor, -10_000);

assert.equal(dreGrupoAceitaTipo("receita_bruta", "entrada"), true);
assert.equal(dreGrupoAceitaTipo("receita_bruta", "saida"), false);
assert.equal(dreGrupoAceitaTipo("fora_dre", "ambos"), true);

const prejuizo = montarDre([
  { valor: 1_000, tipo: "receber", categoriaNome: "Vendas", grupoDre: "receita_bruta" },
  { valor: 1_500, tipo: "pagar", categoriaNome: "Fornecedores", grupoDre: "cmv" },
]);
assert.equal(prejuizo.resultadoLiquido, -500);

console.log("DRE gerencial validada com sucesso.");
