import { revalidatePath } from "next/cache";
import { prisma } from "@/models/db/prisma";
import { negarSemModulo } from "@/lib/permissao";
import { MateriaisClient } from "@/components/configuracoes/MateriaisClient";
import { MATERIAIS_DO_CALCULO, parseNumero, slugId } from "@/models/calc/catalogoIds";
import configCalculoSeed from "@/data/seeds/config-calculo-seed.json";

const PATH = "/configuracoes/materiais";

type Resultado = { ok: boolean; error?: string };

function texto(formData: FormData, key: string) {
  return String(formData.get(key) || "").trim();
}

// ---------------- Materiais ----------------

async function criarMaterial(formData: FormData): Promise<Resultado> {
  "use server";
  const bloqueio = await negarSemModulo("Configurações");
  if (bloqueio) return bloqueio;

  const nome = texto(formData, "nome");
  if (!nome) return { ok: false, error: "Nome obrigatório" };

  const id = slugId(texto(formData, "id") || nome);
  if (!id) return { ok: false, error: "ID inválido — use letras ou números" };

  const existe = await prisma.material.findUnique({ where: { id } });
  if (existe) return { ok: false, error: `Já existe um material com o ID "${id}"` };

  await prisma.material.create({
    data: {
      id,
      nome,
      categoria: texto(formData, "categoria"),
      unidade: id === "tubo_40x30" ? "barra" : texto(formData, "unidade") || "un",
      custo: parseNumero(formData.get("custo")),
    },
  });
  revalidatePath(PATH);
  return { ok: true };
}

async function atualizarMaterial(id: string, formData: FormData): Promise<Resultado> {
  "use server";
  const bloqueio = await negarSemModulo("Configurações");
  if (bloqueio) return bloqueio;

  const nome = texto(formData, "nome");
  if (!nome) return { ok: false, error: "Nome obrigatório" };

  const atual = await prisma.material.findUnique({ where: { id } });
  if (!atual) return { ok: false, error: "Material não encontrado" };

  await prisma.material.update({
    where: { id },
    data: {
      nome,
      categoria: texto(formData, "categoria"),
      unidade: id === "tubo_40x30" ? "barra" : texto(formData, "unidade") || "un",
      custo: parseNumero(formData.get("custo")),
    },
  });
  revalidatePath(PATH);
  return { ok: true };
}

async function excluirMaterial(id: string): Promise<Resultado> {
  "use server";
  const bloqueio = await negarSemModulo("Configurações");
  if (bloqueio) return bloqueio;

  const existe = await prisma.material.findUnique({ where: { id } });
  if (!existe) return { ok: false, error: "Material não encontrado" };

  await prisma.material.delete({ where: { id } });
  revalidatePath(PATH);
  return { ok: true };
}

// ---------------- Motores ----------------

async function criarMotor(formData: FormData): Promise<Resultado> {
  "use server";
  const bloqueio = await negarSemModulo("Configurações");
  if (bloqueio) return bloqueio;

  const nome = texto(formData, "nome");
  if (!nome) return { ok: false, error: "Nome obrigatório" };

  const id = slugId(texto(formData, "id") || nome);
  if (!id) return { ok: false, error: "ID inválido — use letras ou números" };

  const existe = await prisma.motor.findUnique({ where: { id } });
  if (existe) return { ok: false, error: `Já existe um motor com o ID "${id}"` };

  await prisma.motor.create({
    data: {
      id,
      nome,
      tipo: texto(formData, "tipo") || "AC",
      cap: Math.max(0, Math.round(parseNumero(formData.get("cap")))),
      custo: parseNumero(formData.get("custo")),
      central220vInclusa: formData.get("central220vInclusa") === "on",
    },
  });
  revalidatePath(PATH);
  return { ok: true };
}

async function atualizarMotor(id: string, formData: FormData): Promise<Resultado> {
  "use server";
  const bloqueio = await negarSemModulo("Configurações");
  if (bloqueio) return bloqueio;

  const nome = texto(formData, "nome");
  if (!nome) return { ok: false, error: "Nome obrigatório" };

  const atual = await prisma.motor.findUnique({ where: { id } });
  if (!atual) return { ok: false, error: "Motor não encontrado" };

  await prisma.motor.update({
    where: { id },
    data: {
      nome,
      tipo: texto(formData, "tipo") || "AC",
      cap: Math.max(0, Math.round(parseNumero(formData.get("cap")))),
      custo: parseNumero(formData.get("custo")),
      central220vInclusa: formData.get("central220vInclusa") === "on",
    },
  });
  revalidatePath(PATH);
  return { ok: true };
}

async function excluirMotor(id: string): Promise<Resultado> {
  "use server";
  const bloqueio = await negarSemModulo("Configurações");
  if (bloqueio) return bloqueio;

  const existe = await prisma.motor.findUnique({ where: { id } });
  if (!existe) return { ok: false, error: "Motor não encontrado" };

  await prisma.motor.delete({ where: { id } });
  revalidatePath(PATH);
  return { ok: true };
}

// ---------------- Página ----------------

function idsDeMotorEmUso(regraCalculo: unknown): string[] {
  const regra = (regraCalculo || null) as { motorFaixas?: Array<{ motorId?: string }> } | null;
  const faixas =
    regra?.motorFaixas && regra.motorFaixas.length > 0
      ? regra.motorFaixas
      : (configCalculoSeed.motorFaixas as Array<{ motorId?: string }>);
  return Array.from(new Set(faixas.map((f) => String(f?.motorId || "")).filter(Boolean)));
}

export default async function ConfigMateriaisPage() {
  const [materiais, motores, empresa] = await Promise.all([
    prisma.material.findMany({ orderBy: { nome: "asc" } }),
    prisma.motor.findMany({ orderBy: { cap: "asc" } }),
    prisma.empresaConfig.findUnique({ where: { id: 1 } }),
  ]);

  return (
    <MateriaisClient
      materiais={materiais}
      motores={motores}
      margemCliente={empresa?.margemClientePct ?? 25}
      margemParceiro={empresa?.margemParceiroPct ?? 25}
      idsCalculoMaterial={MATERIAIS_DO_CALCULO}
      idsCalculoMotor={idsDeMotorEmUso(empresa?.regraCalculo)}
      acoesMaterial={{
        criar: criarMaterial,
        atualizar: atualizarMaterial,
        excluir: excluirMaterial,
      }}
      acoesMotor={{ criar: criarMotor, atualizar: atualizarMotor, excluir: excluirMotor }}
    />
  );
}
