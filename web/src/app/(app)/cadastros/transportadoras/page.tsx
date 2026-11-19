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
    data: { tipo: "transportadora", ...data },
  });
  revalidatePath("/cadastros/transportadoras");
  return { ok: true };
}

async function atualizar(id: string, formData: FormData) {
  "use server";
  const bloqueio = await negarSemModulo("Cadastros");
  if (bloqueio) return bloqueio;
  const data = pessoaData(formData);
  if (!data.nome) return { ok: false, error: "Nome obrigatório" };
  await prisma.cadastroPessoa.update({ where: { id }, data });
  revalidatePath("/cadastros/transportadoras");
  return { ok: true };
}

async function excluir(id: string) {
  "use server";
  const bloqueio = await negarSemModulo("Cadastros");
  if (bloqueio) return bloqueio;
  await prisma.cadastroPessoa.delete({ where: { id } }).catch(() => null);
  revalidatePath("/cadastros/transportadoras");
  return { ok: true };
}

export default async function TransportadorasPage() {
  const list = await prisma.cadastroPessoa.findMany({
    where: { tipo: "transportadora" },
    orderBy: { createdAt: "desc" },
  });

  return (
    <PessoaCadastroClient
      title="Transportadoras"
      subtitle="Mesmo padrão de cadastro de fornecedor — CNPJ auto-preenche."
      entityLabel="transportadora"
      list={list.map((t) => ({
        id: t.id,
        nome: t.nome,
        telefone: t.telefone,
        email: t.email,
        cidade: t.cidade,
        dados: (t.dados || {}) as { cpfCnpj?: string; cnae?: string },
      }))}
      quickLinks={[
        { href: "/cadastros/clientes", label: "Clientes" },
        { href: "/cadastros/fornecedores", label: "Fornecedores" },
      ]}
      criar={criar}
      atualizar={atualizar}
      excluir={excluir}
    />
  );
}
