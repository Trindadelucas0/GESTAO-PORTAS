import { prisma } from "@/models/db/prisma";
import { hashPassword } from "@/lib/auth";
import { negarSemModulo } from "@/lib/permissao";
import { revalidatePath } from "next/cache";
import { UsuariosClient } from "@/components/modules/usuarios/UsuariosClient";

const ABAS = [
  "Dashboard",
  "Orçamentos",
  "Produção",
  "Vendas",
  "Financeiro",
  "RH",
  "Compras",
  "Estoque",
  "Expedição",
  "Pintura",
  "Configurações",
  "Cadastros",
  "Usuários",
];

async function criar(formData: FormData) {
  "use server";
  const bloqueio = await negarSemModulo("Usuários");
  if (bloqueio) return bloqueio;
  const name = String(formData.get("name") || "").trim();
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const password = String(formData.get("password") || "");
  const perfil = String(formData.get("perfil") || "Vendedor");
  if (!name || !email) return { ok: false, error: "Nome e e-mail obrigatórios" };
  if (password.length < 8) return { ok: false, error: "A senha precisa ter pelo menos 8 caracteres." };
  const exists = await prisma.user.findUnique({ where: { email } });
  if (exists) return { ok: false, error: "E-mail já cadastrado" };
  const abas = ABAS.filter((a) => formData.get(`aba_${a}`) === "on");
  if (abas.length === 0) return { ok: false, error: "Selecione ao menos uma aba." };
  await prisma.user.create({
    data: {
      name,
      email,
      passwordHash: await hashPassword(password),
      perfil,
      abas: abas.length ? abas : ABAS,
    },
  });
  revalidatePath("/usuarios");
  return { ok: true };
}

async function excluir(id: string) {
  "use server";
  const bloqueio = await negarSemModulo("Usuários");
  if (bloqueio) return bloqueio;
  const count = await prisma.user.count();
  if (count <= 1) return { ok: false, error: "Não é possível excluir o último usuário" };
  await prisma.user.delete({ where: { id } }).catch(() => null);
  revalidatePath("/usuarios");
  return { ok: true };
}

export default async function UsuariosPage() {
  const users = await prisma.user.findMany({ orderBy: { createdAt: "asc" } });
  return (
    <UsuariosClient
      users={users.map((u) => ({ id: u.id, name: u.name, email: u.email, perfil: u.perfil }))}
      criar={criar}
      excluir={excluir}
    />
  );
}
