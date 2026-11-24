import { prisma } from "@/models/db/prisma";
import { actionCriarCategoria, actionCriarContaCaixa, actionEditarCategoria } from "@/models/services/financeiroActions";
import { saldosTodasContasCaixa } from "@/models/services/baixarTitulo";
import { ContasClient } from "@/components/modules/financeiro/ContasClient";

export default async function ContasFinanceirasPage() {
  const [saldos, categorias] = await Promise.all([
    saldosTodasContasCaixa(),
    prisma.categoriaFinanceira.findMany({ orderBy: [{ ativo: "desc" }, { nome: "asc" }] }),
  ]);

  const total = saldos.reduce((s, c) => s + c.saldo, 0);

  return (
    <ContasClient
      saldos={saldos}
      categorias={categorias}
      total={total}
      criarConta={actionCriarContaCaixa}
      criarCategoria={actionCriarCategoria}
      editarCategoria={actionEditarCategoria}
    />
  );
}
