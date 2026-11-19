import { prisma } from "@/models/db/prisma";
import { revalidatePath } from "next/cache";
import { ServicosClient } from "@/components/cadastros/ServicosClient";
import { negarSemModulo } from "@/lib/permissao";

async function criar(formData: FormData) {
  "use server";
  const bloqueio = await negarSemModulo("Cadastros");
  if (bloqueio) return bloqueio;
  const descricao = String(formData.get("descricao") || "").trim();
  if (!descricao) return { ok: false, error: "Descrição obrigatória" };
  await prisma.cadastroServico.create({
    data: {
      descricao,
      cnae: String(formData.get("cnae") || ""),
      unidadeMO: String(formData.get("unidadeMO") || "Hora"),
      valor: Number(formData.get("valor") || 0),
    },
  });
  revalidatePath("/cadastros/servicos");
  return { ok: true };
}

async function atualizar(id: string, formData: FormData) {
  "use server";
  const bloqueio = await negarSemModulo("Cadastros");
  if (bloqueio) return bloqueio;
  const descricao = String(formData.get("descricao") || "").trim();
  if (!descricao) return { ok: false, error: "Descrição obrigatória" };
  await prisma.cadastroServico.update({
    where: { id },
    data: {
      descricao,
      cnae: String(formData.get("cnae") || ""),
      unidadeMO: String(formData.get("unidadeMO") || "Hora"),
      valor: Number(formData.get("valor") || 0),
    },
  });
  revalidatePath("/cadastros/servicos");
  return { ok: true };
}

async function excluir(id: string) {
  "use server";
  const bloqueio = await negarSemModulo("Cadastros");
  if (bloqueio) return bloqueio;
  await prisma.cadastroServico.delete({ where: { id } }).catch(() => null);
  revalidatePath("/cadastros/servicos");
  return { ok: true };
}

export default async function ServicosCadastroPage() {
  const list = await prisma.cadastroServico.findMany({ orderBy: { createdAt: "desc" } });
  return (
    <ServicosClient
      list={list.map((s) => ({
        id: s.id,
        descricao: s.descricao,
        cnae: s.cnae,
        unidadeMO: s.unidadeMO,
        valor: s.valor,
      }))}
      criar={criar}
      atualizar={atualizar}
      excluir={excluir}
    />
  );
}
