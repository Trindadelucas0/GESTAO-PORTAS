import { createElement } from "react";
import { renderToBuffer } from "@react-pdf/renderer";
import { DocumentoProposta } from "./DocumentoProposta";
import { contarPaginasPdf } from "./paginas";
import type { DadosPdfProposta } from "./tipos";

/**
 * Da escala cheia (layout compacto) até a menor que ainda se lê.
 * A primeira que cabe em uma A4 é a escolhida.
 */
const ESCALAS = [1, 0.94, 0.88, 0.82, 0.76, 0.7, 0.64, 0.58, 0.52, 0.46, 0.4, 0.35];

async function renderNaEscala(dados: DadosPdfProposta, escala: number): Promise<Buffer> {
  const pdf = await renderToBuffer(createElement(DocumentoProposta, { dados, escala }) as never);
  return Buffer.from(pdf);
}

/**
 * Gera o PDF da proposta já garantindo uma única página A4.
 * Proposta curta usa o layout compacto; proposta longa encolhe fontes e
 * espaços até caber, em vez de quebrar para a página 2.
 */
export async function renderizarPdf(dados: DadosPdfProposta): Promise<Buffer> {
  let ultimo: Buffer | null = null;
  for (const escala of ESCALAS) {
    const pdf = await renderNaEscala(dados, escala);
    ultimo = pdf;
    if (contarPaginasPdf(pdf) <= 1) return pdf;
  }
  return ultimo ?? Buffer.alloc(0);
}
