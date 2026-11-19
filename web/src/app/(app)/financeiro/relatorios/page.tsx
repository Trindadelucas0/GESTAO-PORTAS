import Link from "next/link";
import { Button, Col, Row, DownloadOutlined, LeftOutlined, RightOutlined } from "@/components/ui/antd";
import { ModuleFrame, FormCard, KpiStrip, QuickLinks } from "@/components/ModuleFrame";
import { ValueTable } from "@/components/ui/ValueTable";
import { prisma } from "@/models/db/prisma";
import { monthKey, parseMonthKey } from "@/lib/financeiro";
import { money } from "@/lib/utils";

export default async function RelatoriosPage({
  searchParams,
}: {
  searchParams?: Promise<{ mes?: string }>;
}) {
  const sp = (await searchParams) || {};
  const mes = sp.mes && /^\d{4}-\d{2}$/.test(sp.mes) ? sp.mes : monthKey(new Date());
  const { start, end, label } = parseMonthKey(mes);

  const prev = new Date(start);
  prev.setMonth(prev.getMonth() - 1);
  const next = new Date(start);
  next.setMonth(next.getMonth() + 1);

  const [baixas, categorias] = await Promise.all([
    prisma.baixaFinanceira.findMany({
      where: { pagoEm: { gte: start, lte: end } },
      include: {
        conta: {
          select: { tipo: true, categoriaId: true, categoria: { select: { nome: true } } },
        },
      },
    }),
    prisma.categoriaFinanceira.findMany(),
  ]);

  const catMap = Object.fromEntries(categorias.map((c) => [c.id, c.nome]));

  const entradas = baixas.filter((b) => b.conta.tipo === "receber");
  const saidas = baixas.filter((b) => b.conta.tipo === "pagar");
  const totalEntradas = entradas.reduce((s, b) => s + b.valor, 0);
  const totalSaidas = saidas.reduce((s, b) => s + b.valor, 0);
  const saldo = Math.round((totalEntradas - totalSaidas) * 100) / 100;

  function groupByCategoria(items: typeof baixas) {
    const map = new Map<string, number>();
    for (const b of items) {
      const nome =
        b.conta.categoria?.nome ||
        (b.conta.categoriaId ? catMap[b.conta.categoriaId] : null) ||
        "Sem categoria";
      map.set(nome, (map.get(nome) || 0) + b.valor);
    }
    return [...map.entries()].sort((a, b) => b[1] - a[1]);
  }

  const despesasPorCat = groupByCategoria(saidas).map(([nome, total]) => ({
    key: nome,
    categoria: nome,
    total,
  }));
  const receitasPorCat = groupByCategoria(entradas).map(([nome, total]) => ({
    key: nome,
    categoria: nome,
    total,
  }));

  return (
    <ModuleFrame
      title="Relatórios"
      subtitle={`Resumo mensal — ${label}`}
      actions={
        <>
          <Link href={`/financeiro/relatorios?mes=${monthKey(prev)}`}>
            <Button icon={<LeftOutlined />}>Mês anterior</Button>
          </Link>
          <Link href={`/financeiro/relatorios?mes=${monthKey(next)}`}>
            <Button icon={<RightOutlined />} iconPosition="end">
              Próximo mês
            </Button>
          </Link>
          <Button icon={<DownloadOutlined />} href={`/api/export?kind=financeiro&mes=${mes}`}>
            Exportar Excel
          </Button>
        </>
      }
    >
      <QuickLinks
        links={[
          { href: "/financeiro/fluxo", label: "Fluxo de caixa" },
          { href: "/financeiro/contas", label: "Contas" },
          { href: "/financeiro/receber", label: "A receber" },
          { href: "/financeiro/pagar", label: "A pagar" },
        ]}
      />

      <KpiStrip
        items={[
          { label: "Entradas", value: money(totalEntradas), hint: `${entradas.length} baixas`, tone: "ok" },
          { label: "Saídas", value: money(totalSaidas), hint: `${saidas.length} baixas`, tone: "danger" },
          { label: "Saldo do mês", value: money(saldo) },
        ]}
      />

      <Row gutter={[16, 16]} align="top">
        <Col xs={24} md={12}>
          <FormCard title="Despesas por categoria">
            <ValueTable
              rows={despesasPorCat}
              empty="Sem saídas neste mês."
              scrollX={360}
              columns={[
                { title: "Categoria", key: "categoria" },
                { title: "Total", key: "total", align: "right", format: "money", strong: true },
              ]}
            />
          </FormCard>
        </Col>
        <Col xs={24} md={12}>
          <FormCard title="Receitas por categoria">
            <ValueTable
              rows={receitasPorCat}
              empty="Sem entradas neste mês."
              scrollX={360}
              columns={[
                { title: "Categoria", key: "categoria" },
                { title: "Total", key: "total", align: "right", format: "money", strong: true },
              ]}
            />
          </FormCard>
        </Col>
      </Row>
    </ModuleFrame>
  );
}
