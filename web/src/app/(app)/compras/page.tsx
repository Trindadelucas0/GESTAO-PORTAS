import { prisma } from "@/models/db/prisma";
import { revalidatePath } from "next/cache";
import { criarContasPagar } from "@/models/services/criarContasPagar";
import { ComprasClient } from "@/components/modules/compras/ComprasClient";
import { negarSemModulo } from "@/lib/permissao";

async function novaCompra(formData: FormData) {
  "use server";
  const bloqueio = await negarSemModulo("Compras");
  if (bloqueio) return bloqueio;
  const fornecedorId = String(formData.get("fornecedorId") || "");
  const fornecedorRow = fornecedorId
    ? await prisma.cadastroPessoa.findUnique({ where: { id: fornecedorId } })
    : null;
  if (!fornecedorRow) return { ok: false, error: "Selecione um fornecedor" };

  const numero = String(formData.get("numero") || "");
  const valor = Number(formData.get("valor") || 0);
  if (valor <= 0) return { ok: false, error: "Valor inválido" };
  const formaPagamento = String(formData.get("forma") || "Boleto");
  const itemNome = String(formData.get("item") || "Item");
  const qtd = Number(formData.get("qtd") || 1);
  const parcelas = Math.max(1, Number(formData.get("parcelas") || 1));
  const vencStr = String(formData.get("primeiroVencimento") || "");
  const primeiroVencimento = vencStr ? new Date(vencStr) : new Date();
  const documentoTipo = String(formData.get("documentoTipo") || "boleto");
  const documentoRef = String(formData.get("documentoRef") || "");

  const compra = await prisma.compra.create({
    data: {
      fornecedor: fornecedorRow.nome,
      fornecedorId: fornecedorRow.id,
      numero,
      valor,
      formaPagamento,
      status: "aberta",
      parcelas,
      primeiroVencimento,
      documentoTipo,
      documentoRef,
      itens: [{ nome: itemNome, qtd }],
    },
  });

  const catForn = await prisma.categoriaFinanceira.findFirst({
    where: { nome: "Fornecedores", ativo: true },
  });

  await criarContasPagar({
    descricaoBase: `Compra ${numero || compra.id.slice(0, 6)} — ${fornecedorRow.nome}`,
    valorTotal: valor,
    parcelas,
    primeiroVencimento,
    formaPagamento,
    fornecedorId: fornecedorRow.id,
    compraId: compra.id,
    documentoTipo,
    documentoRef,
    categoriaId: catForn?.id || null,
  });

  const existing = await prisma.estoqueItem.findFirst({ where: { nome: itemNome } });
  if (existing) {
    await prisma.estoqueItem.update({
      where: { id: existing.id },
      data: { quantidade: existing.quantidade + qtd },
    });
  } else {
    await prisma.estoqueItem.create({ data: { nome: itemNome, quantidade: qtd } });
  }

  revalidatePath("/compras");
  revalidatePath("/estoque");
  revalidatePath("/financeiro/pagar");
  revalidatePath("/dashboard");
  return { ok: true };
}

export default async function ComprasPage() {
  const [compras, fornecedores] = await Promise.all([
    prisma.compra.findMany({ orderBy: { createdAt: "desc" } }),
    prisma.cadastroPessoa.findMany({
      where: { tipo: "fornecedor" },
      orderBy: { nome: "asc" },
    }),
  ]);

  return (
    <ComprasClient
      compras={compras.map((c) => ({
        id: c.id,
        numero: c.numero,
        fornecedor: c.fornecedor,
        formaPagamento: c.formaPagamento,
        documentoTipo: c.documentoTipo,
        documentoRef: c.documentoRef,
        parcelas: c.parcelas,
        valor: c.valor,
      }))}
      fornecedores={fornecedores.map((f) => ({ id: f.id, nome: f.nome }))}
      novaCompra={novaCompra}
    />
  );
}
