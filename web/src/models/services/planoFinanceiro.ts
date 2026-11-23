import { randomUUID } from "crypto";
import type { Prisma } from "@prisma/client";
import {
  expandirPlanoPagamento,
  type PlanoPagamentoParte,
} from "@/lib/planoPagamento";

export type CriarPlanoFinanceiroInput = {
  tipo: "receber" | "pagar";
  descricaoBase: string;
  valorTotal: number;
  plano: PlanoPagamentoParte[];
  categoriaId?: string | null;
  clienteId?: string | null;
  fornecedorId?: string | null;
  compraId?: string | null;
  vendaId?: string | null;
  documentoTipo?: string;
  documentoRef?: string;
  centroCusto?: string;
  dados?: Prisma.InputJsonValue;
};

export async function criarPlanoFinanceiro(
  tx: Prisma.TransactionClient,
  input: CriarPlanoFinanceiroInput
) {
  const parcelas = expandirPlanoPagamento(input.valorTotal, input.plano);
  const grupoId = randomUUID();
  const totalParcelas = parcelas.length;

  const contas = [];
  for (let indice = 0; indice < parcelas.length; indice++) {
    const parcela = parcelas[indice];
    const descricao =
      totalParcelas > 1
        ? `${input.descricaoBase} · parcela ${indice + 1}/${totalParcelas}`
        : input.descricaoBase;
    contas.push(
      await tx.contaFinanceira.create({
        data: {
          tipo: input.tipo,
          descricao,
          valor: parcela.valor,
          valorPago: 0,
          status: "pendente",
          vencimento: parcela.vencimento,
          formaPagamento: parcela.formaPagamento,
          categoriaId: input.categoriaId || null,
          clienteId: input.clienteId || null,
          fornecedorId: input.fornecedorId || null,
          compraId: input.compraId || null,
          vendaId: input.vendaId || null,
          grupoId,
          parcelaN: indice + 1,
          parcelaTotal: totalParcelas,
          documentoTipo: input.documentoTipo || "",
          documentoRef: input.documentoRef || "",
          centroCusto: input.centroCusto || "",
          dados: input.dados,
        },
      })
    );
  }

  return { grupoId, contas };
}
