import { NextResponse } from "next/server";
import { exigirAcessoApi } from "@/lib/permissao";
import { prisma } from "@/models/db/prisma";
import { buildDreExcelBuffer, buildExcelBuffer } from "@/models/services/exportExcel";
import { withApi } from "@/lib/apiError";
import { dreGrupoLabel, linhasExportacaoDre, montarDre } from "@/lib/dre";

export const GET = withApi(async (req: Request) => {
  const { searchParams } = new URL(req.url);
  const kind = searchParams.get("kind") || "estoque";
  const acesso = await exigirAcessoApi(kind === "financeiro" ? "Financeiro" : "Estoque");
  if (acesso instanceof NextResponse) return acesso;

  if (kind === "estoque") {
    const list = await prisma.estoqueItem.findMany({ orderBy: { nome: "asc" } });
    const buf = buildExcelBuffer(
      list.map((i) => ({
        Nome: i.nome,
        SKU: i.sku,
        Unidade: i.unidade,
        Quantidade: i.quantidade,
        Minimo: i.minimo,
      })),
      "Estoque"
    );
    return new NextResponse(new Uint8Array(buf), {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": 'attachment; filename="estoque.xlsx"',
      },
    });
  }

  if (kind === "financeiro") {
    const tipo = searchParams.get("tipo") || undefined;
    const mes = searchParams.get("mes");
    if (mes && /^\d{4}-\d{2}$/.test(mes)) {
      const [y, m] = mes.split("-").map(Number);
      const start = new Date(y, m - 1, 1);
      const end = new Date(y, m, 0, 23, 59, 59);
      const baixas = await prisma.baixaFinanceira.findMany({
        where: { pagoEm: { gte: start, lte: end }, estornadoEm: null },
        include: {
          conta: { include: { categoria: true } },
        },
        orderBy: { pagoEm: "asc" },
      });
      const dre = montarDre(baixas.map((b) => ({
        valor: b.valor,
        tipo: b.conta.tipo as "receber" | "pagar",
        categoriaNome: b.conta.categoria?.nome || null,
        grupoDre: b.conta.categoria?.grupoDre || null,
      })));
      const movimentos = baixas.map((b) => ({
          Data: b.pagoEm.toISOString().slice(0, 10),
          Tipo: b.conta.tipo,
          Descricao: b.conta.descricao,
          "Plano de contas": b.conta.categoria?.nome || "Sem categoria",
          "Grupo DRE": dreGrupoLabel(b.conta.categoria?.grupoDre),
          Valor: b.valor,
          Forma: b.formaPagamento,
        }));
      const buf = buildDreExcelBuffer(linhasExportacaoDre(dre), movimentos, mes);
      return new NextResponse(new Uint8Array(buf), {
        headers: {
          "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          "Content-Disposition": `attachment; filename="dre-${mes}.xlsx"`,
        },
      });
    }
    const list = await prisma.contaFinanceira.findMany({
      where: tipo ? { tipo } : undefined,
      orderBy: { createdAt: "desc" },
    });
    const buf = buildExcelBuffer(
      list.map((c) => ({
        Tipo: c.tipo,
        Descricao: c.descricao,
        Valor: c.valor,
        ValorPago: c.valorPago,
        Status: c.status,
        Forma: c.formaPagamento,
        Vencimento: c.vencimento?.toISOString().slice(0, 10) || "",
      })),
      "Financeiro"
    );
    return new NextResponse(new Uint8Array(buf), {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": 'attachment; filename="financeiro.xlsx"',
      },
    });
  }

  return NextResponse.json({ error: "kind inválido" }, { status: 400 });
});
