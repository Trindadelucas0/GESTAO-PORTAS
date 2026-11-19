import assert from "node:assert/strict";
import { calcularTotaisDocumento } from "../src/models/services/documento/totais";
import { valorPorExtenso } from "../src/models/services/documento/extenso";
import { sugerirDocumento } from "../src/models/services/documento/sugerir";
import { abasEfetivas, rotaPermitida } from "../src/lib/abas";

const semDesconto = calcularTotaisDocumento(
  [
    { quantidade: 2, valorUnitario: 10.5 },
    { quantidade: 1, valorUnitario: 3 },
  ],
  null,
  0,
);
assert.equal(semDesconto.subtotal, 24);
assert.equal(semDesconto.total, 24);

const percentual = calcularTotaisDocumento([{ quantidade: 1, valorUnitario: 200 }], "PERCENTUAL", 10);
assert.equal(percentual.desconto, 20);
assert.equal(percentual.total, 180);

const estoura = calcularTotaisDocumento([{ quantidade: 1, valorUnitario: 50 }], "FIXO", 80);
assert.equal(estoura.desconto, 50);
assert.equal(estoura.total, 0);

assert.equal(valorPorExtenso(0), "zero real");
assert.equal(valorPorExtenso(1), "um real");
assert.match(valorPorExtenso(1250.5), /mil duzentos e cinquenta reais e cinquenta centavos/);

const porta = sugerirDocumento({
  tipo: "peca_completa",
  clienteNome: "Oficina Sul",
  valorFinal: 4321.5,
  dados: {
    medidas: { larguraVaoM: 4, alturaVaoM: 3, lamina: "Chapa 22 Fechada", tipoInstalacao: "atras_vao", guiaCm: 7 },
    acabamento: { acabamento: "Galvanizada", soleira: true, central220v: true },
  },
  calcSnapshot: {
    valorFinal: 4321.5,
    area: 12,
    motor: { nome: "AC 200" },
    eixo: { nome: "Eixo 1.1/2" },
    bom: [{ desc: "Lâmina", quantidade: 12, unidade: "un" }],
  },
  empresa: { validadePropostaDias: 30, prazoEntregaPadrao: "20 dias úteis", corPrimaria: "#C62828" },
  cliente: { nome: "Oficina Sul", email: "a@b.com", telefone: "11999999999", cidade: "Campinas", dados: { cpfCnpj: "123", uf: "SP" } },
});

assert.equal(porta.itens.length, 1);
assert.equal(porta.itens[0].valorUnitario, 4321.5);
assert.match(porta.titulo, /4 × 3 m/);
assert.match(porta.escopo, /Lâmina/);
assert.match(porta.itens[0].detalhe, /AC 200/);
assert.equal(porta.clienteNome, "Oficina Sul");
assert.equal(porta.corTema, "#C62828");

const materiais = sugerirDocumento({
  tipo: "materiais",
  clienteNome: "Loja",
  valorFinal: 118,
  dados: { itens: [{ nome: "Guia", qtd: 2, valor: 50, unidade: "m" }] },
  calcSnapshot: null,
  empresa: { validadePropostaDias: 15 },
});
assert.equal(materiais.itens[0].descricao, "Guia");
assert.equal(materiais.itens[1].descricao, "Impostos e encargos");
assert.equal(materiais.itens[1].valorUnitario, 18);

assert.equal(abasEfetivas(null), null);
assert.equal(abasEfetivas([]), null);
assert.equal(abasEfetivas([""]), null);
assert.deepEqual(abasEfetivas(["Orçamentos"]), ["Orçamentos"]);
assert.equal(rotaPermitida("/rh", null), true);
assert.equal(rotaPermitida("/rh", ["Orçamentos"]), false);
assert.equal(rotaPermitida("/propostas/1/documento", ["Orçamentos"]), true);

console.log("test:documento ok");
