import assert from "node:assert/strict";
import { calcularTotaisDocumento } from "../src/models/services/documento/totais";
import { documentoSchema } from "../src/models/services/documento/schema";
import { custoParaLucroEstimado, lucroEstimado } from "../src/models/services/documento/lucro";
import { corpoDaProposta, totaisDoFormulario, type ValoresProposta } from "../src/components/propostas/documento/tipos";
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

const documentoBase = {
  titulo: "Proposta teste",
  validadeDias: 30,
  corTema: "#C62828",
  itens: [{ descricao: "Porta", quantidade: 1, valorUnitario: 1_000 }],
};
const apuracaoLucro = {
  versaoApuracao: 4, custoMateriais: 400, custoFixo: 100, custoFrete: 50,
  custoInstalacao: 100, imposto: 65, comissao: 35,
};
const custoLucro = custoParaLucroEstimado("peca_completa", apuracaoLucro);
assert.equal(custoLucro, 750);
assert.equal(lucroEstimado(750, custoLucro), 0);
assert.equal(lucroEstimado(900.25, custoLucro), 150.25);
assert.equal(lucroEstimado(700, custoLucro), -50);
assert.equal(custoParaLucroEstimado("servicos", apuracaoLucro), null);
assert.equal(custoParaLucroEstimado("revendedor", { ...apuracaoLucro, imposto: undefined }), null);
assert.equal(custoParaLucroEstimado("peca_completa", { ...apuracaoLucro, versaoApuracao: 2 }), null);
assert.equal(
  documentoSchema.safeParse({ ...documentoBase, descontoTipo: "PERCENTUAL", descontoValor: 100 }).success,
  true,
);
assert.equal(
  documentoSchema.safeParse({ ...documentoBase, descontoTipo: "PERCENTUAL", descontoValor: 100.01 }).success,
  false,
);
assert.equal(
  documentoSchema.safeParse({ ...documentoBase, descontoTipo: "FIXO", descontoValor: 1_000 }).success,
  true,
);
assert.equal(
  documentoSchema.safeParse({ ...documentoBase, descontoTipo: "FIXO", descontoValor: 1_000.01 }).success,
  false,
);

const formulario: ValoresProposta = {
  modoCliente: "avulso",
  itens: [...documentoBase.itens, { descricao: " ", quantidade: 1, valorUnitario: 99 }],
};
for (const descontoTipo of ["PERCENTUAL", "FIXO", null] as const) {
  const valores = { ...formulario, descontoTipo, descontoValor: descontoTipo === "FIXO" ? 100.25 : 10.25 };
  const corpo = corpoDaProposta(valores, "teste");
  const totais = totaisDoFormulario(valores);
  assert.equal(totais.total, descontoTipo === "FIXO" ? 899.75 : descontoTipo === "PERCENTUAL" ? 897.5 : 1_000);
  assert.deepEqual(totais, calcularTotaisDocumento(corpo.itens, corpo.descontoTipo, corpo.descontoValor));
}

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

const origemDuasPortas = {
  tipo: "peca_completa",
  clienteNome: "Cliente teste",
  valorFinal: 5865.624,
  dados: { medidas: { larguraVaoM: 4.3, alturaVaoM: 3.3, qtdPortas: 2 }, acabamento: { central220v: false } },
  calcSnapshot: { valorFinal: 5865.624 },
  empresa: {},
};
assert.throws(() => sugerirDocumento(origemDuasPortas), { status: 409, message: /clique em Recalcular/ });
const duasPortas = sugerirDocumento({
  ...origemDuasPortas,
  calcSnapshot: { qtdPortas: 2, valorFinal: 7797.65, central220vInclusa: true },
});
assert.equal(duasPortas.itens.reduce((soma, item) => soma + item.quantidade, 0), 2);
assert.deepEqual(duasPortas.itens.map((item) => item.valorUnitario), [3898.82, 3898.83]);
assert.equal(calcularTotaisDocumento(duasPortas.itens, null, 0).subtotal, 7797.65);
assert.match(duasPortas.escopo, /central 220 V inclusa no kit/);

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
