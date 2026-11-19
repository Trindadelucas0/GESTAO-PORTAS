import { createElement } from "react";
import { readFile } from "fs/promises";
import path from "path";
import { renderToBuffer } from "@react-pdf/renderer";
import { prisma } from "@/models/db/prisma";
import { calcularTotaisDocumento } from "@/models/services/documento/totais";
import type { DadosDocumento } from "@/models/services/documento/schema";
import { obterDocumento, type DocumentoView } from "@/models/services/documento/documentoService";
import { enderecoDoCadastro } from "@/models/services/documento/sugerir";
import { DocumentoProposta } from "./DocumentoProposta";
import type { DadosPdfProposta, EmpresaPdf } from "./tipos";

export async function renderizarPdf(dados: DadosPdfProposta): Promise<Buffer> {
  return renderToBuffer(createElement(DocumentoProposta, { dados }) as never);
}

async function logoDataUri(url: string | null | undefined): Promise<string | null> {
  if (!url || !url.startsWith("/uploads/")) return null;
  try {
    const full = path.join(process.cwd(), "public", url.replace(/^\//, ""));
    const buf = await readFile(full);
    const ext = path.extname(full).toLowerCase();
    if (ext !== ".png" && ext !== ".jpg" && ext !== ".jpeg") return null;
    const mime = ext === ".png" ? "image/png" : "image/jpeg";
    return `data:${mime};base64,${buf.toString("base64")}`;
  } catch {
    return null;
  }
}

async function empresaParaPdf(logoUrl?: string | null): Promise<EmpresaPdf> {
  const empresa = await prisma.empresaConfig.findUnique({ where: { id: 1 } });
  const nome = empresa?.nome?.trim() || "Gestão Portas";
  const endereco = [empresa?.endereco, empresa?.cidadeEstado].filter(Boolean).join(" — ");
  const logo = await logoDataUri(logoUrl || empresa?.logoUrl);
  return {
    nome,
    razaoSocial: nome,
    cnpj: empresa?.cnpj || null,
    telefone: empresa?.telefone || empresa?.whatsapp || null,
    email: empresa?.email || null,
    endereco: endereco || null,
    municipio: empresa?.cidadeEstado || null,
    logo,
  };
}

function rotuloDesconto(tipo: string | null | undefined, valor: number): string | null {
  if (tipo !== "PERCENTUAL") return null;
  return `${valor.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}%`;
}

function deView(view: DocumentoView, empresa: EmpresaPdf, previa: boolean): DadosPdfProposta {
  return {
    numero: view.numero,
    previa,
    corTema: view.corTema,
    titulo: view.titulo,
    introducao: view.introducao || null,
    escopo: view.escopo || null,
    condicoesPagamento: view.condicoesPagamento || null,
    prazoExecucao: view.prazoExecucao || null,
    observacoes: view.observacoes || null,
    dataEmissao: new Date(view.dataEmissao),
    validadeDias: view.validadeDias,
    validaAte: new Date(view.validaAte),
    responsavel: view.responsavel,
    cliente: {
      nome: view.clienteNome || "Cliente",
      documento: view.clienteDocumento || null,
      email: view.clienteEmail || null,
      telefone: view.clienteTelefone || null,
      endereco: view.clienteEndereco || null,
    },
    itens: view.itens,
    subtotal: view.subtotal,
    descontoRotulo: rotuloDesconto(view.descontoTipo, view.descontoValor),
    desconto: view.desconto,
    total: view.total,
    empresa,
  };
}

export async function pdfDaProposta(id: string) {
  const view = await obterDocumento(id);
  const empresa = await empresaParaPdf(view.logoUrl);
  const pdf = await renderizarPdf(deView(view, empresa, false));
  return { pdf, numero: view.numero };
}

export async function pdfDaPrevia(
  entrada: DadosDocumento,
  extras: { numero: number | null; responsavel: string | null; logoUrl?: string | null },
) {
  const empresa = await empresaParaPdf(extras.logoUrl);
  let cliente = {
    nome: entrada.clienteNome?.trim() || "",
    documento: entrada.clienteDocumento ?? null,
    email: entrada.clienteEmail ?? null,
    telefone: entrada.clienteTelefone ?? null,
    endereco: entrada.clienteEndereco ?? null,
  };
  if (entrada.clienteId) {
    const cadastro = await prisma.cliente.findUnique({ where: { id: entrada.clienteId } });
    if (cadastro) {
      const endereco = enderecoDoCadastro(cadastro);
      cliente = {
        nome: cliente.nome || cadastro.nome,
        documento: cliente.documento || endereco.documento || null,
        email: cliente.email || cadastro.email || null,
        telefone: cliente.telefone || cadastro.telefone || null,
        endereco: cliente.endereco || endereco.endereco || null,
      };
    }
  }

  const totais = calcularTotaisDocumento(entrada.itens, entrada.descontoTipo, entrada.descontoValor);
  const dataEmissao = new Date();
  const validadeDias = entrada.validadeDias;
  const dados: DadosPdfProposta = {
    numero: extras.numero,
    previa: true,
    corTema: entrada.corTema,
    titulo: entrada.titulo,
    introducao: entrada.introducao ?? null,
    escopo: entrada.escopo ?? null,
    condicoesPagamento: entrada.condicoesPagamento ?? null,
    prazoExecucao: entrada.prazoExecucao ?? null,
    observacoes: entrada.observacoes ?? null,
    dataEmissao,
    validadeDias,
    validaAte: new Date(dataEmissao.getTime() + validadeDias * 86_400_000),
    responsavel: extras.responsavel,
    cliente: { ...cliente, nome: cliente.nome || "Cliente" },
    itens: entrada.itens.map((item, indice) => ({
      posicao: indice + 1,
      descricao: item.descricao,
      detalhe: item.detalhe ?? null,
      unidade: item.unidade || "un",
      quantidade: item.quantidade,
      valorUnitario: item.valorUnitario,
      total: totais.totaisItens[indice],
    })),
    subtotal: totais.subtotal,
    descontoRotulo: rotuloDesconto(entrada.descontoTipo, Number(entrada.descontoValor) || 0),
    desconto: totais.desconto,
    total: totais.total,
    empresa,
  };
  return renderizarPdf(dados);
}
