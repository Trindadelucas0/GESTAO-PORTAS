import { prisma } from "@/models/db/prisma";
import { revalidatePath } from "next/cache";

export async function aprovarProposta(opts: {
  propostaId: string;
  gerarOf?: boolean;
}) {
  const gerarOf = opts.gerarOf !== false;
  const p = await prisma.proposta.findUnique({ where: { id: opts.propostaId } });
  if (!p) throw new Error("Proposta não encontrada");
  if (p.status === "aprovada") {
    return { already: true as const, ofId: null as string | null, vendaId: null as string | null };
  }

  await prisma.proposta.update({
    where: { id: p.id },
    data: { status: "aprovada" },
  });

  let ofId: string | null = null;
  if (gerarOf) {
    const of = await prisma.ordemProducao.create({
      data: {
        propostaId: p.id,
        clienteNome: p.clienteNome,
        status: "aguardando_fabricacao",
        dados: { valorFinal: p.valorFinal, tipo: p.tipo, numeroProposta: p.numero },
      },
    });
    ofId = of.id;
  }

  const venda = await prisma.venda.create({
    data: {
      propostaId: p.id,
      clienteNome: p.clienteNome,
      valor: p.valorFinal,
      status: "ativa",
    },
  });

  const venc = new Date();
  venc.setDate(venc.getDate() + 30);

  const catVendas = await prisma.categoriaFinanceira.findFirst({
    where: { nome: "Vendas", ativo: true },
  });

  await prisma.contaFinanceira.create({
    data: {
      tipo: "receber",
      descricao: `Proposta #${p.numero} — ${p.clienteNome}`,
      valor: p.valorFinal,
      valorPago: 0,
      status: "pendente",
      vencimento: venc,
      clienteId: p.clienteId || null,
      categoriaId: catVendas?.id || null,
      dados: { propostaId: p.id, vendaId: venda.id },
    },
  });

  revalidatePath("/gestao");
  revalidatePath("/producao");
  revalidatePath("/expedicao");
  revalidatePath("/vendas");
  revalidatePath("/financeiro/receber");
  revalidatePath("/dashboard");
  revalidatePath(`/propostas/${p.id}/apuracao`);
  revalidatePath(`/propostas/${p.id}/ficha`);

  return { already: false as const, ofId, vendaId: venda.id, gerarOf };
}
