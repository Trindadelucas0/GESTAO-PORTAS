import assert from "node:assert/strict";
import { PLANO_CONTAS_PADRAO } from "../src/lib/planoContas";

const nomes = new Set(PLANO_CONTAS_PADRAO.map((conta) => conta.nome.toLocaleLowerCase("pt-BR")));
assert.equal(PLANO_CONTAS_PADRAO.length, 45, "O catálogo deve ter as 45 contas únicas do extrato");
assert.equal(nomes.size, 45, "O catálogo não pode ter nomes duplicados");
assert.equal(PLANO_CONTAS_PADRAO.filter((conta) => conta.tipo === "entrada").length, 6);
assert.equal(PLANO_CONTAS_PADRAO.filter((conta) => conta.tipo === "saida").length, 38);
assert.equal(PLANO_CONTAS_PADRAO.filter((conta) => conta.tipo === "ambos").length, 1);
assert.ok(PLANO_CONTAS_PADRAO.every((conta) => conta.descricaoUso.trim().length > 0), "Toda conta deve explicar quando usar");

const transferencia = PLANO_CONTAS_PADRAO.find((conta) => conta.nome === "Transferência entre contas próprias");
assert.equal(transferencia?.tipo, "ambos");
assert.equal(transferencia?.impactaResultado, false, "Transferências internas não podem alterar o resultado");

console.log("Plano de contas validado com sucesso.");
