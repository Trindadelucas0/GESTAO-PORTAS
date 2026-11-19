import { prisma } from "@/models/db/prisma";
import { revalidatePath } from "next/cache";
import { EstoqueClient } from "@/components/modules/estoque/EstoqueClient";
import { negarSemModulo } from "@/lib/permissao";

async function salvar(formData: FormData) {
  "use server";
  const bloqueio = await negarSemModulo("Estoque");
  if (bloqueio) return bloqueio;
  const id = String(formData.get("id") || "");
  const nome = String(formData.get("nome") || "").trim();
  if (!nome) return { ok: false, error: "Nome obrigatório" };
  const sku = String(formData.get("sku") || "");
  const unidade = String(formData.get("unidade") || "un");
  const quantidade = Number(formData.get("quantidade") || 0);
  const minimo = Number(formData.get("minimo") || 0);
  if (id) {
    await prisma.estoqueItem.update({
      where: { id },
      data: { nome, sku, unidade, quantidade, minimo },
    });
  } else {
    await prisma.estoqueItem.create({ data: { nome, sku, unidade, quantidade, minimo } });
  }
  revalidatePath("/estoque");
  return { ok: true };
}

async function ajustar(formData: FormData) {
  "use server";
  const bloqueio = await negarSemModulo("Estoque");
  if (bloqueio) return bloqueio;
  const id = String(formData.get("id") || "");
  const delta = Number(formData.get("delta") || 0);
  const item = await prisma.estoqueItem.findUnique({ where: { id } });
  if (!item) return { ok: false };
  await prisma.estoqueItem.update({
    where: { id },
    data: { quantidade: item.quantidade + delta },
  });
  revalidatePath("/estoque");
  return { ok: true };
}

async function excluir(id: string) {
  "use server";
  const bloqueio = await negarSemModulo("Estoque");
  if (bloqueio) return bloqueio;
  await prisma.estoqueItem.delete({ where: { id } }).catch(() => null);
  revalidatePath("/estoque");
  return { ok: true };
}

export default async function EstoquePage() {
  const itens = await prisma.estoqueItem.findMany({ orderBy: { nome: "asc" } });
  const baixos = itens.filter((i) => i.quantidade <= i.minimo).length;

  return (
    <EstoqueClient
      itens={itens}
      baixos={baixos}
      salvar={salvar}
      ajustar={ajustar}
      excluir={excluir}
    />
  );
}
