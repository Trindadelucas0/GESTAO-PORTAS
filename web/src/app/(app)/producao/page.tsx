import { prisma } from "@/models/db/prisma";
import { revalidatePath } from "next/cache";
import type { Prisma } from "@prisma/client";
import { ProducaoClient } from "@/components/modules/producao/ProducaoClient";
import { negarSemModulo } from "@/lib/permissao";

const NEXT: Record<string, string | null> = {
  aguardando_fabricacao: "em_fabricacao",
  em_fabricacao: "aguardando_entrega",
  aguardando_entrega: "entregue",
  entregue: null,
};

async function avancar(id: string) {
  "use server";
  const bloqueio = await negarSemModulo("Produção");
  if (bloqueio) return bloqueio;
  if (!id) return { ok: false as const, error: "ID inválido" };
  const of = await prisma.ordemProducao.findUnique({ where: { id } });
  if (!of) return { ok: false as const, error: "OF não encontrada" };
  const next = NEXT[of.status];
  if (!next) return { ok: false as const, error: "OF já finalizada" };

  if (of.status === "aguardando_fabricacao" && of.propostaId) {
    const p = await prisma.proposta.findUnique({ where: { id: of.propostaId } });
    const snap = p?.calcSnapshot as { bom?: { desc: string; quantidade: number }[] } | null;
    if (snap?.bom?.length) {
      for (const b of snap.bom.slice(0, 5)) {
        const item = await prisma.estoqueItem.findFirst({
          where: { nome: { contains: b.desc.split(" ")[0] || b.desc, mode: "insensitive" } },
        });
        if (item) {
          await prisma.estoqueItem.update({
            where: { id: item.id },
            data: { quantidade: Math.max(0, item.quantidade - (Number(b.quantidade) || 1)) },
          });
        }
      }
    }
  }

  const dados = ((of.dados as Record<string, unknown>) || {}) as Record<string, unknown>;
  const nextDados: Prisma.InputJsonValue =
    next === "aguardando_entrega" || next === "entregue"
      ? ({
          ...dados,
          pacotes: (dados.pacotes as unknown[]) || [{ codigo: `OF${of.numero}-P1`, volumes: 1 }],
        } as Prisma.InputJsonValue)
      : (dados as Prisma.InputJsonValue);

  await prisma.ordemProducao.update({
    where: { id },
    data: {
      status: next,
      dados: nextDados,
    },
  });
  revalidatePath("/producao");
  revalidatePath("/expedicao");
  revalidatePath("/estoque");
  revalidatePath("/dashboard");
  return { ok: true as const };
}

export default async function ProducaoPage() {
  const ofs = await prisma.ordemProducao.findMany({ orderBy: { updatedAt: "desc" } });

  return (
    <ProducaoClient
      ofs={ofs.map((o) => ({
        id: o.id,
        numero: o.numero,
        clienteNome: o.clienteNome,
        status: o.status,
        propostaId: o.propostaId,
      }))}
      avancar={avancar}
    />
  );
}
