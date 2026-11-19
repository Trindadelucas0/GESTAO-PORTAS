"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/models/db/prisma";
import { baixarTitulo } from "@/models/services/baixarTitulo";
import { criarContasPagar } from "@/models/services/criarContasPagar";
import { lancarRapido } from "@/models/services/lancarRapido";
import { negarSemModulo } from "@/lib/permissao";

function revalidateFinanceiro() {
  revalidatePath("/financeiro/pagar");
  revalidatePath("/financeiro/receber");
  revalidatePath("/financeiro/relatorios");
  revalidatePath("/financeiro/fluxo");
  revalidatePath("/financeiro/contas");
  revalidatePath("/dashboard");
}

export async function actionBaixarTitulo(formData: FormData) {
  if (await negarSemModulo("Financeiro")) return;
  const id = String(formData.get("id") || "");
  if (!id) return;
  const valorRaw = formData.get("valor");
  const valor = valorRaw != null && String(valorRaw) !== "" ? Number(valorRaw) : undefined;
  const formaPagamento = String(formData.get("forma") || "") || undefined;
  const contaCaixaId = String(formData.get("contaCaixaId") || "") || null;
  try {
    await baixarTitulo({
      contaId: id,
      valor: valor != null && !Number.isNaN(valor) ? valor : undefined,
      formaPagamento,
      contaCaixaId,
    });
  } catch {
    return;
  }
  revalidateFinanceiro();
}

export async function actionExcluirTitulo(formData: FormData) {
  if (await negarSemModulo("Financeiro")) return;
  const id = String(formData.get("id") || "");
  if (!id) return;
  await prisma.contaFinanceira.delete({ where: { id } }).catch(() => null);
  revalidateFinanceiro();
}

export async function actionLancarReceber(formData: FormData) {
  if (await negarSemModulo("Financeiro")) return;
  const descricao = String(formData.get("descricao") || "").trim();
  const valor = Number(formData.get("valor") || 0);
  if (!descricao || !(valor > 0)) return;
  const vencStr = String(formData.get("vencimento") || "");
  await prisma.contaFinanceira.create({
    data: {
      tipo: "receber",
      descricao,
      valor,
      valorPago: 0,
      formaPagamento: String(formData.get("forma") || "Pix"),
      categoriaId: String(formData.get("categoriaId") || "") || null,
      clienteId: String(formData.get("clienteId") || "") || null,
      centroCusto: String(formData.get("centro") || ""),
      status: "pendente",
      vencimento: vencStr ? new Date(vencStr) : null,
      documentoTipo: String(formData.get("documentoTipo") || ""),
      documentoRef: String(formData.get("documentoRef") || ""),
    },
  });
  revalidateFinanceiro();
}

export async function actionLancarPagar(formData: FormData) {
  if (await negarSemModulo("Financeiro")) return;
  const fornecedorId = String(formData.get("fornecedorId") || "");
  const fornecedor = fornecedorId
    ? await prisma.cadastroPessoa.findUnique({ where: { id: fornecedorId } })
    : null;
  const descricao = String(formData.get("descricao") || "").trim();
  const valor = Number(formData.get("valor") || 0);
  if (!fornecedor || !descricao || !(valor > 0)) return;

  const parcelas = Math.max(1, Number(formData.get("parcelas") || 1));
  const vencStr = String(formData.get("primeiroVencimento") || "");
  const primeiroVencimento = vencStr ? new Date(vencStr) : new Date();

  await criarContasPagar({
    descricaoBase: descricao || `Pagar — ${fornecedor.nome}`,
    valorTotal: valor,
    parcelas,
    primeiroVencimento,
    formaPagamento: String(formData.get("forma") || "Boleto"),
    fornecedorId: fornecedor.id,
    documentoTipo: String(formData.get("documentoTipo") || "boleto"),
    documentoRef: String(formData.get("documentoRef") || ""),
    categoriaId: String(formData.get("categoriaId") || "") || null,
  });
  revalidateFinanceiro();
}

export async function actionLancarRapido(formData: FormData) {
  const bloqueio = await negarSemModulo("Financeiro");
  if (bloqueio) return bloqueio;
  const tipo = String(formData.get("tipo") || "") as "receber" | "pagar";
  if (tipo !== "receber" && tipo !== "pagar") return { ok: false as const };
  const descricao = String(formData.get("descricao") || "").trim();
  const valor = Number(formData.get("valor") || 0);
  const vencStr = String(formData.get("vencimento") || "");
  try {
    await lancarRapido({
      tipo,
      descricao,
      valor,
      vencimento: vencStr ? new Date(vencStr) : new Date(),
      categoriaId: String(formData.get("categoriaId") || "") || null,
      formaPagamento: String(formData.get("forma") || "Pix"),
      contaCaixaId: String(formData.get("contaCaixaId") || "") || null,
      clienteId: String(formData.get("clienteId") || "") || null,
      fornecedorId: String(formData.get("fornecedorId") || "") || null,
      jaLiquidado: formData.get("jaLiquidado") === "on" || formData.get("jaLiquidado") === "true",
    });
  } catch {
    return { ok: false as const };
  }
  revalidateFinanceiro();
  return { ok: true as const };
}

export async function actionCriarContaCaixa(formData: FormData) {
  if (await negarSemModulo("Financeiro")) return;
  const nome = String(formData.get("nome") || "").trim();
  if (!nome) return;
  await prisma.contaCaixa.create({
    data: {
      nome,
      tipo: String(formData.get("tipo") || "caixa"),
      saldoInicial: Number(formData.get("saldoInicial") || 0),
      ativo: true,
    },
  });
  revalidatePath("/financeiro/contas");
  revalidatePath("/dashboard");
}

export async function actionCriarCategoria(formData: FormData) {
  if (await negarSemModulo("Financeiro")) return;
  const nome = String(formData.get("nome") || "").trim();
  if (!nome) return;
  await prisma.categoriaFinanceira.create({
    data: {
      nome,
      tipo: String(formData.get("tipo") || "ambos"),
      ativo: true,
    },
  });
  revalidatePath("/financeiro/contas");
  revalidateFinanceiro();
}
