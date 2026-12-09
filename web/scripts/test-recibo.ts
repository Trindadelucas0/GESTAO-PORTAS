import assert from "node:assert/strict";
import { pdfRecibo } from "../src/models/services/pdf/recibo";
import type { DadosRecibo } from "../src/models/services/recibos";

const dados: DadosRecibo = {
  operacaoId: "operacao-teste", numero: 42,
  empresa: { nome: "GP Portas", cnpj: "", endereco: "", telefone: "", email: "", logoUrl: "" },
  pagador: { nome: "Cliente Teste", documento: "", telefone: "", email: "", endereco: "" },
  referencia: "Venda 10 · Parcela 1/2", descricao: "Instalação de porta", observacoes: "Pagamento confirmado",
  corTema: "#0f766e", pagoEm: "2026-12-09T12:00:00.000Z", valor: 150,
  partes: [{ valor: 100, forma: "Pix" }, { valor: 50, forma: "Dinheiro" }], quitado: false,
};

async function main() {
  for (const [previa, cancelado] of [[true, false], [false, false], [false, true]]) {
    const pdf = await pdfRecibo(dados, previa, cancelado);
    assert.equal(pdf.subarray(0, 4).toString(), "%PDF");
    assert.ok(pdf.length > 1000);
  }
  assert.equal(dados.partes.reduce((s, p) => s + p.valor, 0), dados.valor);
  console.log("PDF de recibo: prévia, final e cancelado válidos.");
}

main().catch((erro) => { console.error(erro); process.exitCode = 1; });
