import { prisma } from "@/models/db/prisma";
import { randomUUID } from "crypto";

export type CriarContasPagarInput = {
  descricaoBase: string;
  valorTotal: number;
  parcelas: number;
  primeiroVencimento: Date;
  formaPagamento?: string;
  fornecedorId?: string | null;
  compraId?: string | null;
  documentoTipo?: string;
  documentoRef?: string;
  centroCusto?: string;
  categoriaId?: string | null;
};

function addMonths(date: Date, months: number) {
  const d = new Date(date);
  d.setMonth(d.getMonth() + months);
  return d;
}

/** Divide valor em N parcelas; última absorve centavos. */
export function splitParcelas(valorTotal: number, n: number): number[] {
  const total = Math.round(valorTotal * 100);
  const partes = Math.max(1, Math.floor(n) || 1);
  const base = Math.floor(total / partes);
  const valores: number[] = [];
  let soma = 0;
  for (let i = 0; i < partes - 1; i++) {
    valores.push(base / 100);
    soma += base;
  }
  valores.push((total - soma) / 100);
  return valores;
}

export async function criarContasPagar(input: CriarContasPagarInput) {
  const n = Math.max(1, Math.min(60, Math.floor(input.parcelas) || 1));
  const valores = splitParcelas(input.valorTotal, n);
  const grupoId = randomUUID();
  const docs = {
    documentoTipo: input.documentoTipo || "boleto",
    documentoRef: input.documentoRef || "",
  };

  const created = [];
  for (let i = 0; i < n; i++) {
    const row = await prisma.contaFinanceira.create({
      data: {
        tipo: "pagar",
        descricao: n > 1 ? `${input.descricaoBase} · parcela ${i + 1}/${n}` : input.descricaoBase,
        valor: valores[i],
        status: "pendente",
        vencimento: addMonths(input.primeiroVencimento, i),
        formaPagamento: input.formaPagamento || "Boleto",
        fornecedorId: input.fornecedorId || null,
        compraId: input.compraId || null,
        grupoId,
        parcelaN: i + 1,
        parcelaTotal: n,
        documentoTipo: docs.documentoTipo,
        documentoRef: docs.documentoRef,
        centroCusto: input.centroCusto || "",
        categoriaId: input.categoriaId || null,
        valorPago: 0,
      },
    });
    created.push(row);
  }
  return { grupoId, contas: created };
}

export function saldoGrupo(
  contas: { status: string; valor: number; parcelaN: number | null }[]
) {
  const pendentes = contas.filter((c) => c.status !== "pago");
  return {
    total: contas.reduce((s, c) => s + c.valor, 0),
    pago: contas.filter((c) => c.status === "pago").reduce((s, c) => s + c.valor, 0),
    aberto: pendentes.reduce((s, c) => s + c.valor, 0),
    faltantes: pendentes.length,
    totalParcelas: contas.length,
  };
}
