/**
 * Suite local de regras (sem login) — espelha T01–T04, T07–T10.
 */
import {
  precoComMargem,
  ajusteLarguraCm,
  calcularPorta,
  totalMateriais,
  totalServicos,
  round2,
} from "../app/src/lib/calcEngine.js";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const tests = [];
function assert(id, name, pass, expected, obtained) {
  tests.push({ id, name, pass, expected, obtained });
  console.log(pass ? "PASS" : "FAIL", id, name);
}

assert("T01", "preço margem 25%", precoComMargem(150, 25) === 200, 200, precoComMargem(150, 25));
assert("T02", "atras vão guia7 +10", ajusteLarguraCm("Atrás do vão", 7) === 10, 10, ajusteLarguraCm("Atrás do vão", 7));
assert("T03", "mista guia7 -1", ajusteLarguraCm("Mista", 7) === -1, -1, ajusteLarguraCm("Mista", 7));
assert("T04", "entre paredes -12", ajusteLarguraCm("Entre paredes", 7) === -12, -12, ajusteLarguraCm("Entre paredes", 7));

const calc = calcularPorta({
  largura: 3.5,
  altura: 2.8,
  tipoInstalacao: "Atrás do vão",
  guia: 7,
  laminaId: "lamina_lisa_22",
  instalacao: 1500,
  frete: 350,
  solda: 280,
  usarTravaLaminas: true,
});
assert("T02b", "área 9.8", calc.area === 9.8, 9.8, calc.area);
assert("T05", "trava qty > 0", calc.qtdTrava > 0, ">0", calc.qtdTrava);
assert("T06", "eixo 114 para área pequena", calc.eixo.id === "eixo_114", "eixo_114", calc.eixo.id);
assert("T07", "motor 200 para 9.8m²", calc.motor.id === "ac_200", "ac_200", calc.motor.id);
assert("T10", "valorFinal number", typeof calc.valorFinal === "number" && calc.valorFinal > 0, ">0", calc.valorFinal);

const mat = totalMateriais([{ custo: 150, quantidade: 1 }], "cliente");
assert("T08", "materiais imposto", mat.total === 216, 216, mat.total);
const srv = totalServicos([{ quantidade: 1, valorUnitario: 100 }]);
assert("T09", "serviços 6%", srv.imposto === 6, 6, srv.imposto);

const tall = calcularPorta({ largura: 3, altura: 4, tipoInstalacao: "Mista", guia: 5 });
assert("T07b", "upgrade motor por altura", tall.motor.cap > 200, ">200", tall.motor.cap);

const summary = { pass: tests.filter((t) => t.pass).length, fail: tests.filter((t) => !t.pass).length, total: tests.length };
fs.writeFileSync(
  path.join(__dirname, "..", "docs", "captures", "testes-motor-local.json"),
  JSON.stringify({ summary, tests, sampleCalc: calc }, null, 2)
);
console.log("summary", summary);
process.exit(summary.fail ? 1 : 0);
