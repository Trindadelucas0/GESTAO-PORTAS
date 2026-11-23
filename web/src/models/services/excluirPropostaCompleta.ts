import { prisma } from "@/models/db/prisma";

export type ResultadoExclusaoProposta =
  | {
      ok: true;
      removidos: {
        propostas: number;
        ordensProducao: number;
        vendas: number;
        titulosReceber: number;
      };
    }
  | { ok: false; error: string };

/**
 * Remove uma proposta e todos os registros operacionais gerados por sua aprovação.
 * A transação é bloqueada se o título a receber já possuir baixa, pois nesse caso
 * a remoção apagaria histórico financeiro real.
 */
export async function excluirPropostaCompleta(propostaId: string): Promise<ResultadoExclusaoProposta> {
  if (!propostaId) return { ok: false, error: "Proposta inválida." };

  return prisma.$transaction(async (tx) => {
    const proposta = await tx.proposta.findUnique({
      where: { id: propostaId },
      select: { id: true },
    });
    if (!proposta) return { ok: false, error: "Proposta não encontrada." };

    const titulos = await tx.contaFinanceira.findMany({
      where: {
        dados: {
          path: ["propostaId"],
          equals: propostaId,
        },
      },
      select: {
        id: true,
        valorPago: true,
        baixas: { select: { id: true }, take: 1 },
      },
    });

    const possuiMovimentoFinanceiro = titulos.some(
      (titulo) => titulo.valorPago > 0 || titulo.baixas.length > 0
    );
    if (possuiMovimentoFinanceiro) {
      return {
        ok: false,
        error:
          "Esta proposta possui recebimento registrado. Estorne a baixa financeira antes de excluir.",
      };
    }

    const ordens = await tx.ordemProducao.deleteMany({ where: { propostaId } });
    const vendas = await tx.venda.deleteMany({ where: { propostaId } });
    const contas = titulos.length
      ? await tx.contaFinanceira.deleteMany({ where: { id: { in: titulos.map((titulo) => titulo.id) } } })
      : { count: 0 };
    await tx.proposta.delete({ where: { id: propostaId } });

    return {
      ok: true,
      removidos: {
        propostas: 1,
        ordensProducao: ordens.count,
        vendas: vendas.count,
        titulosReceber: contas.count,
      },
    };
  });
}
