import assert from "node:assert/strict";
import { expandirPlanoPagamento, parsePlanoPagamento } from "../src/lib/planoPagamento";

const plano = parsePlanoPagamento([
  { modo: "percentual", valor: 30, formaPagamento: "Dinheiro", parcelas: 1, primeiroVencimento: "2026-11-23" },
  { modo: "percentual", valor: 20, formaPagamento: "Pix", parcelas: 1, primeiroVencimento: "2026-12-10" },
  { modo: "percentual", valor: 50, formaPagamento: "Boleto", parcelas: 3, primeiroVencimento: "2027-01-31" },
]);
const parcelas = expandirPlanoPagamento(1000, plano);
assert.equal(parcelas.length, 5);
assert.equal(Math.round(parcelas.reduce((soma, parcela) => soma + parcela.valor, 0) * 100), 100000);
assert.deepEqual(parcelas.map((p) => p.formaPagamento), ["Dinheiro", "Pix", "Boleto", "Boleto", "Boleto"]);
assert.deepEqual(parcelas.slice(2).map((p) => p.vencimento.toISOString().slice(0, 10)), ["2027-01-31", "2027-02-28", "2027-03-31"]);

assert.throws(() => expandirPlanoPagamento(1000, [
  { modo: "percentual", valor: 90, formaPagamento: "Pix", parcelas: 1, primeiroVencimento: "2026-11-23" },
]), /igual ao valor total/);

console.log("Plano de pagamento: OK");
