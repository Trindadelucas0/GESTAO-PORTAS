import { prisma } from "@/models/db/prisma";
import { revalidatePath } from "next/cache";
import { ClientesClient } from "@/components/cadastros/ClientesClient";
import { negarSemModulo } from "@/lib/permissao";

async function criar(formData: FormData) {
  "use server";
  const bloqueio = await negarSemModulo("Cadastros");
  if (bloqueio) return bloqueio;
  const nome = String(formData.get("nome") || "").trim();
  if (!nome) return { ok: false, error: "Nome obrigatório" };
  await prisma.cliente.create({
    data: {
      nome,
      telefone: String(formData.get("telefone") || ""),
      cidade: String(formData.get("cidade") || ""),
      email: String(formData.get("email") || ""),
      obs: String(formData.get("obs") || ""),
      dados: {
        cpfCnpj: String(formData.get("cpfCnpj") || ""),
        endereco: String(formData.get("endereco") || ""),
        bairro: String(formData.get("bairro") || ""),
        uf: String(formData.get("uf") || ""),
        cep: String(formData.get("cep") || ""),
        cnae: String(formData.get("cnae") || ""),
      },
    },
  });
  revalidatePath("/cadastros/clientes");
  revalidatePath("/propostas/nova");
  return { ok: true };
}

async function atualizar(id: string, formData: FormData) {
  "use server";
  const bloqueio = await negarSemModulo("Cadastros");
  if (bloqueio) return bloqueio;
  const nome = String(formData.get("nome") || "").trim();
  if (!nome) return { ok: false, error: "Nome obrigatório" };
  await prisma.cliente.update({
    where: { id },
    data: {
      nome,
      telefone: String(formData.get("telefone") || ""),
      cidade: String(formData.get("cidade") || ""),
      email: String(formData.get("email") || ""),
      obs: String(formData.get("obs") || ""),
      dados: {
        cpfCnpj: String(formData.get("cpfCnpj") || ""),
        endereco: String(formData.get("endereco") || ""),
        bairro: String(formData.get("bairro") || ""),
        uf: String(formData.get("uf") || ""),
        cep: String(formData.get("cep") || ""),
        cnae: String(formData.get("cnae") || ""),
      },
    },
  });
  revalidatePath("/cadastros/clientes");
  return { ok: true };
}

async function excluir(id: string) {
  "use server";
  const bloqueio = await negarSemModulo("Cadastros");
  if (bloqueio) return bloqueio;
  await prisma.cliente.delete({ where: { id } }).catch(() => null);
  revalidatePath("/cadastros/clientes");
  return { ok: true };
}

export default async function ClientesCadastroPage() {
  const list = await prisma.cliente.findMany({ orderBy: { createdAt: "desc" } });
  return (
    <ClientesClient
      list={list.map((c) => ({
        id: c.id,
        nome: c.nome,
        telefone: c.telefone,
        email: c.email,
        cidade: c.cidade,
        obs: c.obs,
        dados: (c.dados || {}) as Record<string, string>,
      }))}
      criar={criar}
      atualizar={atualizar}
      excluir={excluir}
    />
  );
}
