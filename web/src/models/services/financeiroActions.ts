"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/models/db/prisma";
import { baixarTitulo, estornarBaixa } from "@/models/services/baixarTitulo";
import { criarPlanoFinanceiro } from "@/models/services/planoFinanceiro";
import { lancarRapido } from "@/models/services/lancarRapido";
import { negarSemModulo } from "@/lib/permissao";
import { readSession } from "@/lib/auth";
import { parsePlanoPagamento, planoPadrao } from "@/lib/planoPagamento";
import type { FormaPagamento } from "@/lib/financeiro";

function revalidateFinanceiro() {
  for (const path of ["/financeiro/pagar", "/financeiro/receber", "/financeiro/relatorios", "/financeiro/fluxo", "/financeiro/contas", "/dashboard"]) revalidatePath(path);
}

export async function actionBaixarTitulo(formData: FormData) {
  if (await negarSemModulo("Financeiro")) return { ok: false as const, error: "Sem permissão" };
  const id = String(formData.get("id") || "");
  if (!id) return { ok: false as const, error: "Título não informado" };
  const valorRaw = formData.get("valor");
  const valor = valorRaw != null && String(valorRaw) !== "" ? Number(valorRaw) : undefined;
  const partesRaw = String(formData.get("partes") || "");
  const session = await readSession();
  try {
    await baixarTitulo({ contaId: id, partes: partesRaw ? JSON.parse(partesRaw) : undefined,
      valor: valor != null && !Number.isNaN(valor) ? valor : undefined,
      formaPagamento: String(formData.get("forma") || "") || undefined,
      contaCaixaId: String(formData.get("contaCaixaId") || "") || null,
      registradoPor: session?.id || "" });
  } catch (error) {
    return { ok: false as const, error: error instanceof Error ? error.message : "Erro ao registrar baixa" };
  }
  revalidateFinanceiro();
  return { ok: true as const };
}

export async function actionEstornarBaixa(formData: FormData) {
  if (await negarSemModulo("Financeiro")) return { ok: false as const, error: "Sem permissão" };
  const session = await readSession();
  try {
    await estornarBaixa({ operacaoId: String(formData.get("operacaoId") || ""), motivo: String(formData.get("motivo") || ""), estornadoPor: session?.id || "" });
  } catch (error) {
    return { ok: false as const, error: error instanceof Error ? error.message : "Erro ao estornar" };
  }
  revalidateFinanceiro();
  return { ok: true as const };
}

export async function actionExcluirTitulo(formData: FormData) {
  if (await negarSemModulo("Financeiro")) return { ok: false as const, error: "Sem permissão" };
  const id = String(formData.get("id") || "");
  const titulo = id ? await prisma.contaFinanceira.findUnique({ where: { id }, select: { compraId: true, vendaId: true, _count: { select: { baixas: true } } } }) : null;
  if (!titulo || titulo.compraId || titulo.vendaId || titulo._count.baixas) return { ok: false as const, error: "Título de origem ou com histórico de baixa não pode ser excluído" };
  await prisma.contaFinanceira.delete({ where: { id } });
  revalidateFinanceiro();
  return { ok: true as const };
}

function planoDoFormulario(formData: FormData, forma: FormaPagamento, vencimento: string) {
  const raw = String(formData.get("plano") || "");
  return raw ? parsePlanoPagamento(raw) : planoPadrao(forma, vencimento);
}

export async function actionLancarReceber(formData: FormData) {
  if (await negarSemModulo("Financeiro")) return { ok: false as const, error: "Sem permissão" };
  const descricao = String(formData.get("descricao") || "").trim();
  const valor = Number(formData.get("valor") || 0);
  const vencimento = String(formData.get("vencimento") || "");
  if (!descricao || !(valor > 0) || !vencimento) return { ok: false as const, error: "Informe descrição, valor e vencimento" };
  try {
    await prisma.$transaction((tx) => criarPlanoFinanceiro(tx, { tipo: "receber", descricaoBase: descricao, valorTotal: valor,
      plano: planoDoFormulario(formData, String(formData.get("forma") || "Pix") as FormaPagamento, vencimento),
      categoriaId: String(formData.get("categoriaId") || "") || null, clienteId: String(formData.get("clienteId") || "") || null,
      centroCusto: String(formData.get("centro") || ""), documentoTipo: String(formData.get("documentoTipo") || ""), documentoRef: String(formData.get("documentoRef") || "") }));
  } catch (error) { return { ok: false as const, error: error instanceof Error ? error.message : "Erro ao lançar" }; }
  revalidateFinanceiro();
  return { ok: true as const };
}

export async function actionLancarPagar(formData: FormData) {
  if (await negarSemModulo("Financeiro")) return { ok: false as const, error: "Sem permissão" };
  const fornecedorId = String(formData.get("fornecedorId") || "");
  const fornecedor = fornecedorId ? await prisma.cadastroPessoa.findUnique({ where: { id: fornecedorId } }) : null;
  const descricao = String(formData.get("descricao") || "").trim();
  const valor = Number(formData.get("valor") || 0);
  const vencimento = String(formData.get("primeiroVencimento") || "");
  if (!fornecedor || !descricao || !(valor > 0) || !vencimento) return { ok: false as const, error: "Revise fornecedor, descrição, valor e vencimento" };
  try {
    await prisma.$transaction((tx) => criarPlanoFinanceiro(tx, { tipo: "pagar", descricaoBase: descricao, valorTotal: valor,
      plano: planoDoFormulario(formData, String(formData.get("forma") || "Boleto") as FormaPagamento, vencimento), fornecedorId: fornecedor.id,
      documentoTipo: String(formData.get("documentoTipo") || "boleto"), documentoRef: String(formData.get("documentoRef") || ""), categoriaId: String(formData.get("categoriaId") || "") || null }));
  } catch (error) { return { ok: false as const, error: error instanceof Error ? error.message : "Erro ao lançar" }; }
  revalidateFinanceiro();
  return { ok: true as const };
}

export async function actionLancarRapido(formData: FormData) {
  const bloqueio = await negarSemModulo("Financeiro"); if (bloqueio) return bloqueio;
  const tipo = String(formData.get("tipo") || "") as "receber" | "pagar";
  if (tipo !== "receber" && tipo !== "pagar") return { ok: false as const };
  try {
    const vencStr = String(formData.get("vencimento") || "");
    await lancarRapido({ tipo, descricao: String(formData.get("descricao") || "").trim(), valor: Number(formData.get("valor") || 0), vencimento: vencStr ? new Date(vencStr) : new Date(),
      categoriaId: String(formData.get("categoriaId") || "") || null, formaPagamento: String(formData.get("forma") || "Pix"), contaCaixaId: String(formData.get("contaCaixaId") || "") || null,
      clienteId: String(formData.get("clienteId") || "") || null, fornecedorId: String(formData.get("fornecedorId") || "") || null, jaLiquidado: ["on", "true"].includes(String(formData.get("jaLiquidado"))) });
  } catch { return { ok: false as const }; }
  revalidateFinanceiro(); return { ok: true as const };
}

export async function actionCriarContaCaixa(formData: FormData) {
  if (await negarSemModulo("Financeiro")) return;
  const nome = String(formData.get("nome") || "").trim(); if (!nome) return;
  await prisma.contaCaixa.create({ data: { nome, tipo: String(formData.get("tipo") || "caixa"), saldoInicial: Number(formData.get("saldoInicial") || 0), ativo: true } });
  revalidatePath("/financeiro/contas"); revalidatePath("/dashboard");
}

export async function actionCriarCategoria(formData: FormData) {
  if (await negarSemModulo("Financeiro")) return;
  const nome = String(formData.get("nome") || "").trim(); if (!nome) return;
  await prisma.categoriaFinanceira.create({ data: { nome, tipo: String(formData.get("tipo") || "ambos"), ativo: true } });
  revalidatePath("/financeiro/contas"); revalidateFinanceiro();
}
