import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/models/db/prisma";

export const reciboEdicao = z.object({
  descricao: z.string().trim().min(3).max(1000),
  observacoes: z.string().trim().max(1500).default(""),
  corTema: z.string().regex(/^#[0-9a-fA-F]{6}$/),
});

export type DadosRecibo = {
  operacaoId: string;
  numero: number | null;
  empresa: { nome: string; cnpj: string; endereco: string; telefone: string; email: string; logoUrl: string };
  pagador: { nome: string; documento: string; telefone: string; email: string; endereco: string };
  referencia: string;
  descricao: string;
  observacoes: string;
  corTema: string;
  pagoEm: string;
  valor: number;
  partes: { valor: number; forma: string }[];
  quitado: boolean;
};

export async function origemRecibo(operacaoId: string, db: Prisma.TransactionClient = prisma): Promise<DadosRecibo | null> {
  const baixas = await db.baixaFinanceira.findMany({
    where: { operacaoId, conta: { tipo: "receber" } },
    include: { conta: { include: { cliente: true, venda: { include: { proposta: true } } } } },
    orderBy: { createdAt: "asc" },
  });
  if (!baixas.length || baixas.some((b) => b.estornadoEm) || new Set(baixas.map((b) => b.contaId)).size !== 1) return null;
  const empresa = await db.empresaConfig.findUnique({ where: { id: 1 } });
  const conta = baixas[0].conta;
  const cliente = conta.cliente;
  const dadosTitulo = conta.dados && typeof conta.dados === "object" && !Array.isArray(conta.dados) ? conta.dados as Record<string, unknown> : {};
  const propostaId = typeof dadosTitulo.propostaId === "string" ? dadosTitulo.propostaId : conta.venda?.propostaId;
  const proposta = propostaId ? await db.proposta.findUnique({ where: { id: propostaId } }) : null;
  const legado = !proposta ? /^Proposta #(\d+) — (.+)$/.exec(conta.descricao) : null;
  const propostaLegada = legado ? await db.proposta.findFirst({ where: { numero: Number(legado[1]), clienteNome: legado[2] } }) : null;
  const propostaOrigem = proposta || propostaLegada;
  const cadastro = cliente?.dados && typeof cliente.dados === "object" && !Array.isArray(cliente.dados)
    ? cliente.dados as Record<string, unknown> : {};
  const valor = Math.round(baixas.reduce((s, b) => s + b.valor, 0) * 100) / 100;
  const recebidoAteData = await db.baixaFinanceira.aggregate({
    where: { contaId: conta.id, estornadoEm: null, pagoEm: { lte: baixas[0].pagoEm } },
    _sum: { valor: true },
  });
  const referencia = [conta.venda ? `Venda ${conta.venda.numero}` : "", propostaOrigem ? `Proposta ${propostaOrigem.numero}` : "", conta.parcelaN ? `Parcela ${conta.parcelaN}/${conta.parcelaTotal || "?"}` : ""].filter(Boolean).join(" · ");
  return {
    operacaoId, numero: null,
    empresa: { nome: empresa?.nome || "", cnpj: empresa?.cnpj || "", endereco: empresa?.endereco || "", telefone: empresa?.telefone || "", email: empresa?.email || "", logoUrl: empresa?.logoUrl || "" },
    pagador: { nome: cliente?.nome || conta.venda?.clienteNome || propostaOrigem?.clienteNome || "", documento: String(cadastro.cpfCnpj || propostaOrigem?.clienteDocumento || ""), telefone: cliente?.telefone || propostaOrigem?.clienteTelefoneDoc || "", email: cliente?.email || propostaOrigem?.clienteEmailDoc || "", endereco: String(cadastro.endereco || propostaOrigem?.clienteEndereco || "") },
    referencia: referencia || conta.documentoRef || conta.descricao,
    descricao: conta.descricao, observacoes: "", corTema: empresa?.corPrimaria || "#0f766e",
    pagoEm: baixas[0].pagoEm.toISOString(), valor,
    partes: baixas.map((b) => ({ valor: b.valor, forma: b.formaPagamento })),
    quitado: (recebidoAteData._sum.valor || 0) >= conta.valor - 0.001,
  };
}

export async function obterRecibo(operacaoId: string) {
  const recibo = await prisma.recibo.findUnique({ where: { operacaoId } });
  const origem = await origemRecibo(operacaoId);
  if (!recibo && !origem) return null;
  const dados = recibo?.dados as DadosRecibo | null;
  return { recibo, origem, dados: recibo?.status === "rascunho" && origem ? { ...origem, descricao: recibo.descricao, observacoes: recibo.observacoes, corTema: recibo.corTema } : dados || origem };
}

export async function salvarRecibo(operacaoId: string, entrada: unknown, finalizar: boolean) {
  const edicao = reciboEdicao.parse(entrada);
  return prisma.$transaction(async (tx) => {
    const existente = await tx.recibo.findUnique({ where: { operacaoId } });
    if (existente && existente.status !== "rascunho") throw new Error("Recibo finalizado não pode ser alterado");
    const baixas = await tx.baixaFinanceira.findMany({ where: { operacaoId, conta: { tipo: "receber" } } });
    if (!baixas.length || baixas.some((b) => b.estornadoEm) || new Set(baixas.map((b) => b.contaId)).size !== 1) throw new Error("Recebimento válido não encontrado");
    const origem = await origemRecibo(operacaoId, tx);
    if (!origem) throw new Error("Recebimento válido não encontrado");
    const dados = { ...origem, ...edicao };
    let numero: number | null = null;
    if (finalizar) {
      const sequencia = await tx.reciboSequencia.upsert({ where: { id: 1 }, create: { id: 1, ultimo: 1 }, update: { ultimo: { increment: 1 } } });
      numero = sequencia.ultimo;
      dados.numero = numero;
    }
    return tx.recibo.upsert({
      where: { operacaoId },
      create: { operacaoId, ...edicao, numero, status: finalizar ? "finalizado" : "rascunho", finalizadoEm: finalizar ? new Date() : null, dados: dados as unknown as Prisma.InputJsonValue },
      update: { ...edicao, numero, status: finalizar ? "finalizado" : "rascunho", finalizadoEm: finalizar ? new Date() : null, dados: dados as unknown as Prisma.InputJsonValue },
    });
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
}
