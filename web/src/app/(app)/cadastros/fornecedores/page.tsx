import { prisma } from "@/models/db/prisma";
import { revalidatePath } from "next/cache";
import { PessoaCadastroClient } from "@/components/cadastros/PessoaCadastroClient";
import { negarSemModulo } from "@/lib/permissao";

function pessoaData(formData: FormData) {
  return {
    nome: String(formData.get("nome") || "").trim(),
    telefone: String(formData.get("telefone") || ""),
    cidade: String(formData.get("cidade") || ""),
    email: String(formData.get("email") || ""),
    dados: {
      cpfCnpj: String(formData.get("cpfCnpj") || ""),
      cnae: String(formData.get("cnae") || ""),
    },
  };
}

async function criar(formData: FormData) {
  "use server";
  const bloqueio = await negarSemModulo("Cadastros");
  if (bloqueio) return bloqueio;
  const data = pessoaData(formData);
  if (!data.nome) return { ok: false, error: "Nome obrigatório" };
  await prisma.cadastroPessoa.create({
    data: { tipo: "fornecedor", ...data },
  });
  revalidatePath("/cadastros/fornecedores");
  revalidatePath("/compras");
  revalidatePath("/financeiro/pagar");
  return { ok: true };
}

async function atualizar(id: string, formData: FormData) {
  "use server";
  const bloqueio = await negarSemModulo("Cadastros");
  if (bloqueio) return bloqueio;
  const data = pessoaData(formData);
  if (!data.nome) return { ok: false, error: "Nome obrigatório" };
  await prisma.cadastroPessoa.update({ where: { id }, data });
  revalidatePath("/cadastros/fornecedores");
  revalidatePath("/compras");
  revalidatePath("/financeiro/pagar");
  return { ok: true };
}

async function excluir(id: string) {
  "use server";
  const bloqueio = await negarSemModulo("Cadastros");
  if (bloqueio) return bloqueio;
  await prisma.cadastroPessoa.delete({ where: { id } }).catch(() => null);
  revalidatePath("/cadastros/fornecedores");
  return { ok: true };
}

export default async function FornecedoresPage() {
  const list = await prisma.cadastroPessoa.findMany({
    where: { tipo: "fornecedor" },
    orderBy: { createdAt: "desc" },
  });

  return (
    <PessoaCadastroClient
      title="Fornecedores"
      subtitle="Usados em compras e contas a pagar."
      entityLabel="fornecedor"
      list={list.map((f) => ({
        id: f.id,
        nome: f.nome,
        telefone: f.telefone,
        email: f.email,
        cidade: f.cidade,
        dados: (f.dados || {}) as { cpfCnpj?: string; cnae?: string },
      }))}
      quickLinks={[
        { href: "/compras", label: "Compras" },
        { href: "/financeiro/pagar", label: "Contas a pagar" },
        { href: "/cadastros/clientes", label: "Clientes" },
      ]}
      criar={criar}
      atualizar={atualizar}
      excluir={excluir}
    />
  );
}
