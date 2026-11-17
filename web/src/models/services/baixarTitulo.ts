import { prisma } from "@/models/db/prisma";
import { saldoAberto } from "@/lib/financeiro";

export type BaixarTituloInput = {
  contaId: string;
  valor?: number;
  formaPagamento?: string;
  contaCaixaId?: string | null;
  pagoEm?: Date;
  observacao?: string;
};

/** Registra baixa (parcial ou total) e atualiza valorPago/status do título. */
export async function baixarTitulo(input: BaixarTituloInput) {
  const conta = await prisma.contaFinanceira.findUnique({ where: { id: input.contaId } });
  if (!conta) throw new Error("Título não encontrado");
  if (conta.status === "pago") throw new Error("Título já está quitado");

  const aberto = saldoAberto(conta);
  if (aberto <= 0) throw new Error("Sem saldo em aberto");

  const valorBaixa =
    input.valor != null && input.valor > 0
      ? Math.min(Math.round(input.valor * 100) / 100, aberto)
      : aberto;

  if (valorBaixa <= 0) throw new Error("Valor de baixa inválido");

  const pagoEm = input.pagoEm || new Date();
  const forma = input.formaPagamento || conta.formaPagamento || "Pix";

  const baixa = await prisma.baixaFinanceira.create({
    data: {
      contaId: conta.id,
      valor: valorBaixa,
      pagoEm,
      formaPagamento: forma,
      contaCaixaId: input.contaCaixaId || null,
      observacao: input.observacao || "",
    },
  });

  const novoPago = Math.round((conta.valorPago + valorBaixa) * 100) / 100;
  const quitado = novoPago >= conta.valor - 0.001;

  await prisma.contaFinanceira.update({
    where: { id: conta.id },
    data: {
      valorPago: quitado ? conta.valor : novoPago,
      status: quitado ? "pago" : "pendente",
      pagoEm: quitado ? pagoEm : conta.pagoEm,
      formaPagamento: forma,
    },
  });

  return { baixa, quitado, valorBaixa };
}

export async function saldoContaCaixa(contaCaixaId: string) {
  const conta = await prisma.contaCaixa.findUnique({ where: { id: contaCaixaId } });
  if (!conta) return 0;

  const baixas = await prisma.baixaFinanceira.findMany({
    where: { contaCaixaId },
    include: { conta: { select: { tipo: true } } },
  });

  let saldo = conta.saldoInicial;
  for (const b of baixas) {
    if (b.conta.tipo === "receber") saldo += b.valor;
    else saldo -= b.valor;
  }
  return Math.round(saldo * 100) / 100;
}

export async function saldosTodasContasCaixa() {
  const contas = await prisma.contaCaixa.findMany({
    where: { ativo: true },
    orderBy: { nome: "asc" },
  });
  const result = [];
  for (const c of contas) {
    const saldo = await saldoContaCaixa(c.id);
    result.push({ ...c, saldo });
  }
  return result;
}

export async function saldoAtualTotal() {
  const contas = await saldosTodasContasCaixa();
  return Math.round(contas.reduce((s, c) => s + c.saldo, 0) * 100) / 100;
}
