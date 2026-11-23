import Link from "next/link";
import { Button, Col, Row, Title, DownloadOutlined, LeftOutlined, RightOutlined } from "@/components/ui/antd";
import { ModuleFrame, FormCard, KpiStrip, QuickLinks } from "@/components/ModuleFrame";
import { ValueTable } from "@/components/ui/ValueTable";
import { FinanceiroDateControl } from "@/components/modules/financeiro/FinanceiroDateControl";
import { prisma } from "@/models/db/prisma";
import {
  addMonthsClamped,
  dateKey,
  endOfDay,
  formatDateBr,
  monthKey,
  parseDateKey,
  parseMonthKey,
} from "@/lib/financeiro";
import { money } from "@/lib/utils";

export default async function RelatoriosPage({
  searchParams,
}: {
  searchParams?: Promise<{ mes?: string; data?: string }>;
}) {
  const sp = (await searchParams) || {};
  const mesLegado = sp.mes && /^\d{4}-\d{2}$/.test(sp.mes) ? sp.mes : null;
  const fallback = mesLegado ? parseMonthKey(mesLegado).end : new Date();
  const dataReferencia = parseDateKey(sp.data, fallback);
  const data = dateKey(dataReferencia);
  const mes = monthKey(dataReferencia);
  const { start, end, label } = parseMonthKey(mes);
  const prev = addMonthsClamped(dataReferencia, -1);
  const next = addMonthsClamped(dataReferencia, 1);
  const limiteAcumulado = endOfDay(dataReferencia);

  const [baixas, categorias, entradasAcumuladas, saidasAcumuladas] = await Promise.all([
    prisma.baixaFinanceira.findMany({
      where: { pagoEm: { gte: start, lte: end }, estornadoEm: null },
      include: {
        conta: {
          select: { tipo: true, categoriaId: true, categoria: { select: { nome: true } } },
        },
      },
    }),
    prisma.categoriaFinanceira.findMany(),
    prisma.baixaFinanceira.aggregate({
      _sum: { valor: true },
      where: { pagoEm: { lte: limiteAcumulado }, estornadoEm: null, conta: { tipo: "receber" } },
    }),
    prisma.baixaFinanceira.aggregate({
      _sum: { valor: true },
      where: { pagoEm: { lte: limiteAcumulado }, estornadoEm: null, conta: { tipo: "pagar" } },
    }),
  ]);

  const catMap = Object.fromEntries(categorias.map((c) => [c.id, c.nome]));

  const entradas = baixas.filter((b) => b.conta.tipo === "receber");
  const saidas = baixas.filter((b) => b.conta.tipo === "pagar");
  const totalEntradas = entradas.reduce((s, b) => s + b.valor, 0);
  const totalSaidas = saidas.reduce((s, b) => s + b.valor, 0);
  const saldo = Math.round((totalEntradas - totalSaidas) * 100) / 100;
  const totalEntradasAcumuladas = entradasAcumuladas._sum.valor || 0;
  const totalSaidasAcumuladas = saidasAcumuladas._sum.valor || 0;
  const saldoAcumulado = Math.round((totalEntradasAcumuladas - totalSaidasAcumuladas) * 100) / 100;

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
          <FinanceiroDateControl
            label="Data-limite"
            pathname="/financeiro/relatorios"
            value={data}
          />
          <Link href={`/financeiro/relatorios?data=${dateKey(prev)}`}>
            <Button icon={<LeftOutlined />}>Mês anterior</Button>
          </Link>
          <Link href={`/financeiro/relatorios?data=${dateKey(next)}`}>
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
          { href: `/financeiro/fluxo?periodo=mes&data=${data}`, label: "Fluxo de caixa" },
          { href: "/financeiro/contas", label: "Contas" },
          { href: "/financeiro/receber", label: "A receber" },
          { href: "/financeiro/pagar", label: "A pagar" },
        ]}
      />

      <section aria-labelledby="resumo-mensal">
        <Title id="resumo-mensal" level={5} style={{ marginTop: 0 }}>
          Resumo do mês
        </Title>
        <KpiStrip
          items={[
            { label: "Entradas", value: money(totalEntradas), hint: `${entradas.length} baixas`, tone: "ok" },
            { label: "Saídas", value: money(totalSaidas), hint: `${saidas.length} baixas`, tone: "danger" },
            { label: "Saldo do mês", value: money(saldo) },
          ]}
        />
      </section>

      <section aria-labelledby="resumo-acumulado">
        <Title id="resumo-acumulado" level={5} style={{ marginTop: 0 }}>
          Acumulado até {formatDateBr(dataReferencia)}
        </Title>
        <KpiStrip
          items={[
            { label: "Entradas acumuladas", value: money(totalEntradasAcumuladas), tone: "ok" },
            { label: "Saídas acumuladas", value: money(totalSaidasAcumuladas), tone: "danger" },
            { label: "Saldo acumulado", value: money(saldoAcumulado) },
          ]}
        />
      </section>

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
