import { prisma } from "@/models/db/prisma";
import { revalidatePath } from "next/cache";
import type { Prisma } from "@prisma/client";
import { ExpedicaoClient } from "@/components/modules/expedicao/ExpedicaoClient";
import { negarSemModulo } from "@/lib/permissao";

async function addPacote(id: string, volumes: number) {
  "use server";
  const bloqueio = await negarSemModulo("Expedição");
  if (bloqueio) return bloqueio;
  if (!id) return { ok: false as const, error: "ID inválido" };
  if (!volumes || volumes < 1) return { ok: false as const, error: "Volumes inválidos" };
  const of = await prisma.ordemProducao.findUnique({ where: { id } });
  if (!of) return { ok: false as const, error: "OF não encontrada" };
  const dados = ((of.dados as Record<string, unknown>) || {}) as Record<string, unknown>;
  const pacotes = Array.isArray(dados.pacotes) ? [...(dados.pacotes as object[])] : [];
  pacotes.push({
    codigo: `OF${of.numero}-P${pacotes.length + 1}`,
    volumes: volumes || 1,
    etiqueta: `SO-OF${of.numero}-${pacotes.length + 1}`,
  });
  await prisma.ordemProducao.update({
    where: { id },
    data: { dados: { ...dados, pacotes } as Prisma.InputJsonValue },
  });
  revalidatePath("/expedicao");
  return { ok: true as const };
}

async function marcarEntregue(id: string) {
  "use server";
  const bloqueio = await negarSemModulo("Expedição");
  if (bloqueio) return bloqueio;
  if (!id) return { ok: false as const, error: "ID inválido" };
  await prisma.ordemProducao.update({ where: { id }, data: { status: "entregue" } });
  revalidatePath("/expedicao");
  revalidatePath("/producao");
  return { ok: true as const };
}

export default async function ExpedicaoPage() {
  const list = await prisma.ordemProducao.findMany({
    where: { status: { in: ["aguardando_entrega", "entregue", "em_fabricacao"] } },
    orderBy: { updatedAt: "desc" },
  });

  return (
    <ExpedicaoClient
      list={list.map((o) => {
        const dados =
          (o.dados as { pacotes?: { codigo: string; volumes: number; etiqueta?: string }[] }) || {};
        return {
          id: o.id,
          numero: o.numero,
          clienteNome: o.clienteNome,
          status: o.status,
          propostaId: o.propostaId,
          pacotes: dados.pacotes || [],
        };
      })}
      addPacote={addPacote}
      marcarEntregue={marcarEntregue}
    />
  );
}
