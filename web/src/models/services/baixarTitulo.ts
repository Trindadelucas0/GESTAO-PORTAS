import { randomUUID } from "crypto";
import { Prisma } from "@prisma/client";
import { prisma } from "@/models/db/prisma";
import { FORMAS_PAGAMENTO } from "@/lib/financeiro";

export type BaixaParteInput = {
  valor: number;
  formaPagamento: string;
  contaCaixaId?: string | null;
  observacao?: string;
};

export type BaixarTituloInput = {
  contaId: string;
  partes?: BaixaParteInput[];
  valor?: number;
  formaPagamento?: string;
  contaCaixaId?: string | null;
  pagoEm?: Date;
  observacao?: string;
  registradoPor?: string;
};

function arredondar(valor: number) {
  return Math.round(valor * 100) / 100;
}

function validarPartes(partes: BaixaParteInput[]) {
  if (partes.length < 1 || partes.length > 10) throw new Error("Informe de uma a dez formas");
  for (const parte of partes) {
    if (!(Number(parte.valor) > 0)) throw new Error("Valor de baixa inválido");
    if (!FORMAS_PAGAMENTO.includes(parte.formaPagamento as (typeof FORMAS_PAGAMENTO)[number])) {
      throw new Error("Forma de pagamento inválida");
    }
  }
}

/** Registra uma baixa parcial ou total, inclusive dividida entre várias formas. */
export async function baixarTitulo(input: BaixarTituloInput) {
  return prisma.$transaction(async (tx) => {
    const conta = await tx.contaFinanceira.findUnique({ where: { id: input.contaId } });
    if (!conta) throw new Error("Título não encontrado");

    const agregado = await tx.baixaFinanceira.aggregate({
      where: { contaId: conta.id, estornadoEm: null },
      _sum: { valor: true },
    });
    const pagoAtual = arredondar(agregado._sum.valor || 0);
    const aberto = arredondar(conta.valor - pagoAtual);
    if (aberto <= 0) throw new Error("Título já está quitado");

    const partes = input.partes?.length
      ? input.partes
      : [{
          valor: input.valor == null ? aberto : Number(input.valor),
          formaPagamento: input.formaPagamento || "Pix",
          contaCaixaId: input.contaCaixaId,
          observacao: input.observacao,
        }];
    validarPartes(partes);

    const totalBaixa = arredondar(partes.reduce((soma, parte) => soma + Number(parte.valor), 0));
    if (totalBaixa > aberto + 0.001) throw new Error("O total informado supera o saldo em aberto");

    const contasIds = [...new Set(partes.map((parte) => parte.contaCaixaId).filter(Boolean))] as string[];
    if (contasIds.length) {
      const quantidade = await tx.contaCaixa.count({ where: { id: { in: contasIds }, ativo: true } });
      if (quantidade !== contasIds.length) throw new Error("Conta de caixa inválida ou inativa");
    }

    const operacaoId = randomUUID();
    const pagoEm = input.pagoEm || new Date();
    const baixas = [];
    for (const parte of partes) {
      baixas.push(await tx.baixaFinanceira.create({
        data: {
          contaId: conta.id,
          valor: arredondar(Number(parte.valor)),
          pagoEm,
          formaPagamento: parte.formaPagamento,
          contaCaixaId: parte.contaCaixaId || null,
          observacao: String(parte.observacao || "").slice(0, 500),
          operacaoId,
          registradoPor: input.registradoPor || "",
        },
      }));
    }

    const novoPago = arredondar(pagoAtual + totalBaixa);
    const quitado = novoPago >= conta.valor - 0.001;
    await tx.contaFinanceira.update({
      where: { id: conta.id },
      data: {
        valorPago: quitado ? conta.valor : novoPago,
        status: quitado ? "pago" : "pendente",
        pagoEm: quitado ? pagoEm : null,
        formaPagamento: partes.length === 1 ? partes[0].formaPagamento : "Misto",
      },
    });
    return { baixas, operacaoId, quitado, valorBaixa: totalBaixa };
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
}

export async function estornarBaixa(input: { operacaoId: string; motivo: string; estornadoPor?: string }) {
  const motivo = input.motivo.trim();
  if (motivo.length < 3 || motivo.length > 500) throw new Error("Informe o motivo do estorno");

  return prisma.$transaction(async (tx) => {
    const baixas = await tx.baixaFinanceira.findMany({
      where: { operacaoId: input.operacaoId, estornadoEm: null },
    });
    if (!baixas.length) throw new Error("Baixa não encontrada ou já estornada");

    await tx.baixaFinanceira.updateMany({
      where: { operacaoId: input.operacaoId, estornadoEm: null },
      data: {
        estornadoEm: new Date(),
        estornoMotivo: motivo,
        estornadoPor: input.estornadoPor || "",
      },
    });

    const recibo = await tx.recibo.findUnique({ where: { operacaoId: input.operacaoId } });
    if (recibo) await tx.recibo.update({ where: { id: recibo.id }, data: { status: "cancelado", canceladoEm: new Date(), motivoCancelamento: motivo } });

    for (const contaId of [...new Set(baixas.map((baixa) => baixa.contaId))]) {
      const conta = await tx.contaFinanceira.findUnique({ where: { id: contaId } });
      if (!conta) continue;
      const agregado = await tx.baixaFinanceira.aggregate({
        where: { contaId, estornadoEm: null },
        _sum: { valor: true },
      });
      const valorPago = arredondar(agregado._sum.valor || 0);
      const quitado = valorPago >= conta.valor - 0.001;
      await tx.contaFinanceira.update({
        where: { id: contaId },
        data: {
          valorPago: quitado ? conta.valor : valorPago,
          status: quitado ? "pago" : "pendente",
          pagoEm: quitado ? conta.pagoEm : null,
        },
      });
    }
    return { quantidade: baixas.length };
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
}

export async function saldoContaCaixa(contaCaixaId: string) {
  const conta = await prisma.contaCaixa.findUnique({ where: { id: contaCaixaId } });
  if (!conta) return 0;
  const baixas = await prisma.baixaFinanceira.findMany({
    where: { contaCaixaId, estornadoEm: null },
    include: { conta: { select: { tipo: true } } },
  });
  let saldo = conta.saldoInicial;
  for (const baixa of baixas) saldo += baixa.conta.tipo === "receber" ? baixa.valor : -baixa.valor;
  return arredondar(saldo);
}

export async function saldosTodasContasCaixa() {
  const contas = await prisma.contaCaixa.findMany({ where: { ativo: true }, orderBy: { nome: "asc" } });
  return Promise.all(contas.map(async (conta) => ({ ...conta, saldo: await saldoContaCaixa(conta.id) })));
}

export async function saldoAtualTotal() {
  const contas = await saldosTodasContasCaixa();
  return arredondar(contas.reduce((soma, conta) => soma + conta.saldo, 0));
}
