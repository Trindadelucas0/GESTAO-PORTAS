import { prisma } from "@/models/db/prisma";
import { baixarTitulo } from "@/models/services/baixarTitulo";

export type LancarRapidoInput = {
  tipo: "receber" | "pagar";
  descricao: string;
  valor: number;
  vencimento?: Date;
  categoriaId?: string | null;
  formaPagamento?: string;
  contaCaixaId?: string | null;
  clienteId?: string | null;
  fornecedorId?: string | null;
  /** Se true, cria título e baixa total na hora. */
  jaLiquidado?: boolean;
};

export async function lancarRapido(input: LancarRapidoInput) {
  const valor = Math.round(Number(input.valor) * 100) / 100;
  if (!(valor > 0)) throw new Error("Valor inválido");
  const descricao = String(input.descricao || "").trim();
  if (!descricao) throw new Error("Descrição obrigatória");

  const vencimento = input.vencimento || new Date();
  const forma = input.formaPagamento || "Pix";

  const conta = await prisma.contaFinanceira.create({
    data: {
      tipo: input.tipo,
      descricao,
      valor,
      valorPago: 0,
      status: "pendente",
      vencimento,
      formaPagamento: forma,
      categoriaId: input.categoriaId || null,
      clienteId: input.clienteId || null,
      fornecedorId: input.fornecedorId || null,
    },
  });

  if (input.jaLiquidado) {
    await baixarTitulo({
      contaId: conta.id,
      valor,
      formaPagamento: forma,
      contaCaixaId: input.contaCaixaId,
      pagoEm: new Date(),
    });
  }

  return conta;
}
