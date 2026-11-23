import { prisma } from "@/models/db/prisma";
import { revalidatePath } from "next/cache";
import { VendasClient } from "@/components/modules/vendas/VendasClient";
import { negarSemModulo } from "@/lib/permissao";
import { parsePlanoPagamento } from "@/lib/planoPagamento";
import { criarPlanoFinanceiro } from "@/models/services/planoFinanceiro";

async function novaVenda(formData: FormData) {
  "use server";
  const bloqueio = await negarSemModulo("Vendas");
  if (bloqueio) return bloqueio;
  const clienteNome = String(formData.get("clienteNome") || "").trim();
  const valor = Number(formData.get("valor") || 0);
  const plano = parsePlanoPagamento(String(formData.get("plano") || ""));
  if (!clienteNome) return { ok: false, error: "Cliente obrigatório" };
  if (valor <= 0) return { ok: false, error: "Valor inválido" };
  await prisma.$transaction(async (tx) => {
    const venda = await tx.venda.create({ data: { clienteNome, valor, formaPagamento: plano.length > 1 ? "Misto" : plano[0].formaPagamento, status: "ativa" } });
    await criarPlanoFinanceiro(tx, { tipo: "receber", descricaoBase: `Venda manual — ${clienteNome}`, valorTotal: valor, plano,
      vendaId: venda.id, clienteId: String(formData.get("clienteId") || "") || null });
  });
  revalidatePath("/vendas");
  revalidatePath("/financeiro/receber");
  revalidatePath("/dashboard");
  return { ok: true };
}

export default async function VendasPage() {
  const [vendas, clientes] = await Promise.all([
    prisma.venda.findMany({
      orderBy: { createdAt: "desc" },
      include: { proposta: { select: { id: true, numero: true } } },
    }),
    prisma.cliente.findMany({ orderBy: { nome: "asc" }, select: { id: true, nome: true } }),
  ]);

  return (
    <VendasClient
      vendas={vendas.map((v) => ({
        id: v.id,
        numero: v.numero,
        clienteNome: v.clienteNome,
        formaPagamento: v.formaPagamento,
        valor: v.valor,
        status: v.status,
        createdAt: v.createdAt.toISOString(),
        proposta: v.proposta,
      }))}
      clientes={clientes}
      novaVenda={novaVenda}
    />
  );
}
