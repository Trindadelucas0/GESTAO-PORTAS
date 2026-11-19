import assert from "node:assert/strict";
import { createElement } from "react";
import { Document, Page, Text, renderToBuffer } from "@react-pdf/renderer";
import { contarPaginasPdf } from "../src/models/services/pdf/proposta/paginas";
import { renderizarPdf } from "../src/models/services/pdf/proposta/renderizar";
import type { DadosPdfProposta, ItemPdf } from "../src/models/services/pdf/proposta/tipos";
import { buildPropostaPdf, type PropostaPdfInput } from "../src/models/services/pdfProposta";

function item(posicao: number, longo: boolean): ItemPdf {
  return {
    posicao,
    descricao: longo
      ? `Porta de enrolar automática ${posicao} com lâmina fechada, guia e soleira`
      : `Porta automática ${posicao}`,
    detalhe: longo ? "Motor AC, eixo tubular, pintura eletrostática e instalação inclusa no vão." : null,
    unidade: "un",
    quantidade: 1,
    valorUnitario: 4500 + posicao * 25,
    total: 4500 + posicao * 25,
  };
}

function proposta(qtd: number, longo = false): DadosPdfProposta {
  const itens = Array.from({ length: qtd }, (_, indice) => item(indice + 1, longo));
  const subtotal = itens.reduce((soma, atual) => soma + atual.total, 0);
  const agora = new Date("2026-11-19T12:00:00Z");
  return {
    numero: 42,
    previa: false,
    corTema: "#C62828",
    titulo: longo ? "Fornecimento e instalação de portas de enrolar automáticas do galpão industrial" : "Porta de enrolar 4 × 3 m",
    introducao: longo
      ? "Agradecemos a oportunidade. Esta proposta reúne o fornecimento, a instalação e o comissionamento das portas, com os itens, valores e condições comerciais descritos abaixo."
      : "Agradecemos a oportunidade de apresentar nossa proposta.",
    escopo: longo
      ? "Inclui medição do vão, fabricação da lâmina, motor, eixo, guias, soleira, instalação elétrica básica e teste de funcionamento. Não inclui obra civil, adequação de rede nem remoção de porta existente."
      : "Fabricação e instalação da porta, com motor e eixo.",
    condicoesPagamento: longo
      ? "50% na aprovação da proposta e 50% na entrega, via PIX ou boleto."
      : "50% na aprovação e 50% na entrega",
    prazoExecucao: longo ? "20 dias úteis após a aprovação e a medição no local" : "20 dias úteis",
    observacoes: longo
      ? "A garantia é de 12 meses contra defeitos de fabricação. A rede elétrica e o ponto de fixação ficam por conta do cliente. Valores válidos para o endereço informado."
      : "Garantia de 12 meses contra defeitos de fabricação.",
    dataEmissao: agora,
    validadeDias: 15,
    validaAte: new Date("2026-12-04T12:00:00Z"),
    responsavel: "Administrador",
    cliente: {
      nome: "Portões Silva Ltda",
      documento: "12345678000199",
      email: "contato@portoesilva.com.br",
      telefone: "11999990000",
      endereco: "Rua das Portas, 120 - Centro - Campinas/SP - CEP 13010-000",
    },
    itens,
    subtotal,
    descontoRotulo: longo ? "5%" : null,
    desconto: longo ? Math.round(subtotal * 0.05) : 0,
    total: longo ? subtotal - Math.round(subtotal * 0.05) : subtotal,
    empresa: {
      nome: "Gestão Portas",
      razaoSocial: "Gestão Portas",
      cnpj: "11222333000181",
      telefone: "1133334444",
      email: "contato@gestaoportas.com.br",
      endereco: "Av. Industrial, 500 — Campinas/SP",
      municipio: "Campinas/SP",
      logo: null,
    },
  };
}

function entradaJs(qtd: number): PropostaPdfInput {
  return {
    numero: 7,
    clienteNome: "Portões Silva Ltda",
    clienteTelefone: "(11) 99999-0000",
    clienteCidade: "Campinas",
    clienteEmail: "contato@portoesilva.com.br",
    tipo: "Peça completa",
    status: "pronta",
    valorFinal: 18000,
    empresa: {
      nome: "Gestão Portas",
      cnpj: "11.222.333/0001-81",
      endereco: "Av. Industrial, 500",
      cidadeEstado: "Campinas/SP",
      email: "contato@gestaoportas.com.br",
      telefone: "(11) 3333-4444",
      prazoEntregaPadrao: "20 dias úteis",
      validadePropostaDias: 15,
      descontoAVistaPct: 5,
      condicoesPagamento: ["50% na aprovação", "50% na entrega"],
      formasPagamento: ["PIX", "Boleto"],
    },
    itens: Array.from({ length: qtd }, (_, indice) => ({
      nome: `Item ${indice + 1} — porta de enrolar com motor, eixo e instalação`,
      qtd: 1,
      unidade: "un",
      valor: 1500 + indice,
    })),
    resumo: { area: 12, motor: "AC 200", eixo: "1.1/2", valorFabricacao: 9000, valorVenda: 18000, imposto: 1440 },
    observacoes:
      qtd > 6
        ? "Garantia de 12 meses. Rede elétrica por conta do cliente. Esta observação existe para ocupar espaço e garantir que o PDF longo continue em uma única página A4."
        : "Garantia de 12 meses.",
  };
}

async function assertUmaPagina(nome: string, pdf: Buffer) {
  const paginas = contarPaginasPdf(pdf);
  assert.equal(paginas, 1, `${nome} gerou ${paginas} página(s); o PDF precisa caber em uma A4`);
  assert.ok(pdf.subarray(0, 5).toString() === "%PDF-", `${nome} não é um PDF`);
}

async function main() {
  const duas = await renderToBuffer(
    createElement(
      Document,
      null,
      createElement(Page, { size: "A4" }, createElement(Text, null, "Página 1")),
      createElement(Page, { size: "A4" }, createElement(Text, null, "Página 2")),
    ) as never,
  );
  assert.equal(contarPaginasPdf(Buffer.from(duas)), 2, "o contador precisa reconhecer um PDF de 2 páginas");

  await assertUmaPagina("proposta comercial típica", await renderizarPdf(proposta(2)));
  await assertUmaPagina("proposta comercial longa", await renderizarPdf(proposta(18, true)));
  await assertUmaPagina("pdf simples típico", await buildPropostaPdf(entradaJs(3)));
  await assertUmaPagina("pdf simples longo", await buildPropostaPdf(entradaJs(28)));

  console.log("test:pdf ok");
}

main().catch((erro) => {
  console.error(erro);
  process.exit(1);
});
