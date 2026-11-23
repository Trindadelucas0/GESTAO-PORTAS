import { prisma } from "@/models/db/prisma";
import { aprovarProposta } from "@/models/services/aprovarProposta";
import { revalidatePath } from "next/cache";
import { GestaoClient } from "@/components/modules/gestao/GestaoClient";
import { negarSemModulo } from "@/lib/permissao";
import { parsePlanoPagamento } from "@/lib/planoPagamento";

async function aprovar(id: string, gerarOf: boolean, planoJson: string) {
  "use server";
  const bloqueio = await negarSemModulo("Orçamentos");
  if (bloqueio) return bloqueio;
  try {
    const result = await aprovarProposta({ propostaId: id, gerarOf, plano: parsePlanoPagamento(planoJson) });
    revalidatePath("/gestao");
    revalidatePath("/propostas");
    revalidatePath("/vendas");
    revalidatePath("/producao");
    revalidatePath("/financeiro/receber");
    revalidatePath("/dashboard");
    return { ok: true as const, ofId: result.ofId };
  } catch (e) {
    return {
      ok: false as const,
      error: e instanceof Error ? e.message : "Falha ao aprovar",
    };
  }
}

async function recusar(id: string) {
  "use server";
  const bloqueio = await negarSemModulo("Orçamentos");
  if (bloqueio) return bloqueio;
  if (!id) return { ok: false as const, error: "ID inválido" };
  await prisma.proposta.update({ where: { id }, data: { status: "recusada" } });
  revalidatePath("/gestao");
  revalidatePath("/propostas");
  return { ok: true as const };
}

export default async function GestaoPage() {
  const list = await prisma.proposta.findMany({ orderBy: { updatedAt: "desc" } });

  return (
    <GestaoClient
      list={list.map((p) => {
        const snap = p.calcSnapshot as { custoMateriais?: number; valorVenda?: number } | null;
        const custo = snap?.custoMateriais ?? 0;
        const venda = snap?.valorVenda ?? p.valorFinal;
        const margem = venda > 0 ? ((venda - custo) / venda) * 100 : 0;
        return {
          id: p.id,
          numero: p.numero,
          clienteNome: p.clienteNome,
          status: p.status,
          valorFinal: p.valorFinal,
          custo,
          venda,
          margem,
        };
      })}
      aprovar={aprovar}
      recusar={recusar}
    />
  );
}
