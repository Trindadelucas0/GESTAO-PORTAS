import { prisma } from "@/models/db/prisma";
import { revalidatePath } from "next/cache";
import { VendasClient } from "@/components/modules/vendas/VendasClient";
import { negarSemModulo } from "@/lib/permissao";

async function novaVenda(formData: FormData) {
  "use server";
  const bloqueio = await negarSemModulo("Vendas");
  if (bloqueio) return bloqueio;
  const clienteNome = String(formData.get("clienteNome") || "").trim();
  const valor = Number(formData.get("valor") || 0);
  const formaPagamento = String(formData.get("formaPagamento") || "Pix");
  if (!clienteNome) return { ok: false, error: "Cliente obrigatório" };
  if (valor <= 0) return { ok: false, error: "Valor inválido" };
  await prisma.venda.create({ data: { clienteNome, valor, formaPagamento, status: "ativa" } });
  await prisma.contaFinanceira.create({
    data: {
      tipo: "receber",
      descricao: `Venda manual — ${clienteNome}`,
      valor,
      valorPago: 0,
      status: "pendente",
      formaPagamento,
    },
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
