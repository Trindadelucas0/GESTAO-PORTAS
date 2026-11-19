import { prisma } from "@/models/db/prisma";
import { revalidatePath } from "next/cache";
import { ProdutosClient } from "@/components/cadastros/ProdutosClient";
import { negarSemModulo } from "@/lib/permissao";

async function criar(formData: FormData) {
  "use server";
  const bloqueio = await negarSemModulo("Cadastros");
  if (bloqueio) return bloqueio;
  const nome = String(formData.get("nome") || "").trim();
  if (!nome) return { ok: false, error: "Nome obrigatório" };
  await prisma.cadastroProduto.create({
    data: {
      nome,
      unidade: String(formData.get("unidade") || "un"),
      sku: String(formData.get("sku") || ""),
      categoria: String(formData.get("categoria") || ""),
      dados: {
        estoqueMinimo: Number(formData.get("estoqueMinimo") || 0),
        ncm: String(formData.get("ncm") || ""),
      },
    },
  });
  revalidatePath("/cadastros/produtos");
  return { ok: true };
}

async function atualizar(id: string, formData: FormData) {
  "use server";
  const bloqueio = await negarSemModulo("Cadastros");
  if (bloqueio) return bloqueio;
  const nome = String(formData.get("nome") || "").trim();
  if (!nome) return { ok: false, error: "Nome obrigatório" };
  await prisma.cadastroProduto.update({
    where: { id },
    data: {
      nome,
      unidade: String(formData.get("unidade") || "un"),
      sku: String(formData.get("sku") || ""),
      categoria: String(formData.get("categoria") || ""),
      dados: {
        estoqueMinimo: Number(formData.get("estoqueMinimo") || 0),
        ncm: String(formData.get("ncm") || ""),
      },
    },
  });
  revalidatePath("/cadastros/produtos");
  return { ok: true };
}

async function excluir(id: string) {
  "use server";
  const bloqueio = await negarSemModulo("Cadastros");
  if (bloqueio) return bloqueio;
  await prisma.cadastroProduto.delete({ where: { id } }).catch(() => null);
  revalidatePath("/cadastros/produtos");
  return { ok: true };
}

export default async function ProdutosPage() {
  const list = await prisma.cadastroProduto.findMany({ orderBy: { createdAt: "desc" } });
  return (
    <ProdutosClient
      list={list.map((p) => ({
        id: p.id,
        nome: p.nome,
        unidade: p.unidade,
        sku: p.sku,
        categoria: p.categoria,
        dados: (p.dados || {}) as { estoqueMinimo?: number; ncm?: string },
      }))}
      criar={criar}
      atualizar={atualizar}
      excluir={excluir}
    />
  );
}
