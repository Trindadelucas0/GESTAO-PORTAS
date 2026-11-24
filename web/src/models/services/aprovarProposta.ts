import { prisma } from "@/models/db/prisma";
import { revalidatePath } from "next/cache";
import { criarPlanoFinanceiro } from "@/models/services/planoFinanceiro";
import { planoPadrao, type PlanoPagamentoParte } from "@/lib/planoPagamento";

export async function aprovarProposta(opts: { propostaId: string; gerarOf?: boolean; plano?: PlanoPagamentoParte[] }) {
  const gerarOf = opts.gerarOf !== false;
  const p = await prisma.proposta.findUnique({ where: { id: opts.propostaId } });
  if (!p) throw new Error("Proposta não encontrada");
  if (p.status === "aprovada") return { already: true as const, ofId: null as string | null, vendaId: null as string | null };

  const vencimento = new Date(); vencimento.setDate(vencimento.getDate() + 30);
  const plano = opts.plano?.length ? opts.plano : planoPadrao("Pix", vencimento.toISOString().slice(0, 10));
  const categoria = await prisma.categoriaFinanceira.findFirst({ where: { nome: "Recebimento de clientes", ativo: true } });

  const resultado = await prisma.$transaction(async (tx) => {
    await tx.proposta.update({ where: { id: p.id }, data: { status: "aprovada" } });
    let ofId: string | null = null;
    if (gerarOf) {
      const of = await tx.ordemProducao.create({ data: { propostaId: p.id, clienteNome: p.clienteNome, status: "aguardando_fabricacao", dados: { valorFinal: p.valorFinal, tipo: p.tipo, numeroProposta: p.numero } } });
      ofId = of.id;
    }
    const venda = await tx.venda.create({ data: { propostaId: p.id, clienteNome: p.clienteNome, valor: p.valorFinal, formaPagamento: plano.length > 1 ? "Misto" : plano[0].formaPagamento, status: "ativa" } });
    await criarPlanoFinanceiro(tx, { tipo: "receber", descricaoBase: `Proposta #${p.numero} — ${p.clienteNome}`, valorTotal: p.valorFinal, plano,
      clienteId: p.clienteId || null, categoriaId: categoria?.id || null, vendaId: venda.id, dados: { propostaId: p.id, vendaId: venda.id } });
    return { ofId, vendaId: venda.id };
  });

  for (const path of ["/gestao", "/producao", "/expedicao", "/vendas", "/financeiro/receber", "/dashboard", `/propostas/${p.id}/apuracao`, `/propostas/${p.id}/ficha`]) revalidatePath(path);
  return { already: false as const, ...resultado, gerarOf };
}
