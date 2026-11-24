import { Button, DownloadOutlined } from "@/components/ui/antd";
import { ModuleFrame, FormCard, KpiStrip } from "@/components/ModuleFrame";
import { ValueTable } from "@/components/ui/ValueTable";
import { RelatorioPeriodControl } from "@/components/modules/financeiro/FinanceiroPeriodControls";
import {
  FinanceChartCol,
  FinanceChartsRow,
  FinanceHero,
  FinanceiroNav,
  PlanoContasChart,
} from "@/components/modules/financeiro/FinanceiroDashboard";
import { prisma } from "@/models/db/prisma";
import { dateKey, endOfDay, formatDateBr, monthKey, parseDateKey, parseMonthKey } from "@/lib/financeiro";
import { money } from "@/lib/utils";

export default async function RelatoriosPage({
  searchParams,
}: {
  searchParams?: Promise<{ mes?: string; ate?: string; data?: string }>;
}) {
  const sp = (await searchParams) || {};
  const legacyDate = sp.data && /^\d{4}-\d{2}-\d{2}$/.test(sp.data) ? parseDateKey(sp.data) : null;
  const mes = sp.mes && /^\d{4}-\d{2}$/.test(sp.mes) ? sp.mes : monthKey(legacyDate || new Date());
  const { start, end, label } = parseMonthKey(mes);
  const dataCorte = parseDateKey(sp.ate || sp.data, legacyDate || new Date());
  const ate = dateKey(dataCorte);
  const limiteAcumulado = endOfDay(dataCorte);

  const [baixas, entradasAcumuladas, saidasAcumuladas] = await Promise.all([
    prisma.baixaFinanceira.findMany({
      where: { pagoEm: { gte: start, lte: end }, estornadoEm: null },
      include: {
        conta: {
          select: {
            tipo: true,
            descricao: true,
            categoria: { select: { nome: true, impactaResultado: true } },
          },
        },
      },
      orderBy: { pagoEm: "desc" },
    }),
    prisma.baixaFinanceira.findMany({
      where: { pagoEm: { lte: limiteAcumulado }, estornadoEm: null, conta: { tipo: "receber" } },
      select: { valor: true, conta: { select: { categoria: { select: { impactaResultado: true } } } } },
    }),
    prisma.baixaFinanceira.findMany({
      where: { pagoEm: { lte: limiteAcumulado }, estornadoEm: null, conta: { tipo: "pagar" } },
      select: { valor: true, conta: { select: { categoria: { select: { impactaResultado: true } } } } },
    }),
  ]);

  const baixasResultado = baixas.filter((baixa) => baixa.conta.categoria?.impactaResultado !== false);
  const entradas = baixasResultado.filter((baixa) => baixa.conta.tipo === "receber");
  const saidas = baixasResultado.filter((baixa) => baixa.conta.tipo === "pagar");
  const totalEntradas = entradas.reduce((soma, baixa) => soma + baixa.valor, 0);
  const totalSaidas = saidas.reduce((soma, baixa) => soma + baixa.valor, 0);
  const saldo = Math.round((totalEntradas - totalSaidas) * 100) / 100;
  const totalEntradasAcumuladas = entradasAcumuladas.filter((baixa) => baixa.conta.categoria?.impactaResultado !== false).reduce((soma, baixa) => soma + baixa.valor, 0);
  const totalSaidasAcumuladas = saidasAcumuladas.filter((baixa) => baixa.conta.categoria?.impactaResultado !== false).reduce((soma, baixa) => soma + baixa.valor, 0);
  const saldoAcumulado = Math.round((totalEntradasAcumuladas - totalSaidasAcumuladas) * 100) / 100;

  function groupByPlano(items: typeof baixasResultado) {
    const map = new Map<string, number>();
    for (const baixa of items) {
      const nome = baixa.conta.categoria?.nome || "Sem plano de contas";
      map.set(nome, (map.get(nome) || 0) + baixa.valor);
    }
    return [...map.entries()].map(([nome, valor]) => ({ nome, valor }));
  }

  const detalhamento = baixasResultado.map((baixa) => ({
    key: baixa.id,
    data: formatDateBr(baixa.pagoEm),
    descricao: baixa.conta.descricao,
    plano: baixa.conta.categoria?.nome || "Não classificado",
    entrada: baixa.conta.tipo === "receber" ? baixa.valor : null,
    saida: baixa.conta.tipo === "pagar" ? baixa.valor : null,
  }));

  return (
    <ModuleFrame
      title="Relatórios financeiros"
      subtitle="Entenda o resultado do mês e o acumulado até a data escolhida."
      actions={
        <Button icon={<DownloadOutlined />} href={`/api/export?kind=financeiro&mes=${mes}`}>
          Exportar Excel
        </Button>
      }
    >
      <FinanceiroNav active="relatorios" />
      <RelatorioPeriodControl mes={mes} ate={ate} />

      <FinanceHero
        eyebrow={`Resultado de ${label} · mês completo`}
        value={money(saldo)}
        description={`De ${formatDateBr(start)} a ${formatDateBr(end)} entraram ${money(totalEntradas)} e saíram ${money(totalSaidas)}.`}
        tags={[{ label: `Acumulado até ${formatDateBr(dataCorte)}: ${money(saldoAcumulado)}`, tone: saldoAcumulado < 0 ? "danger" : "ok" }]}
      />

      <KpiStrip
        items={[
          { label: "Entradas recebidas no mês", value: money(totalEntradas), hint: `${entradas.length} baixa(s)`, tone: "ok" },
          { label: "Saídas pagas no mês", value: money(totalSaidas), hint: `${saidas.length} baixa(s)`, tone: "danger" },
          { label: "Saldo do mês", value: money(saldo), hint: "entradas menos saídas" },
          { label: `Saldo acumulado até ${formatDateBr(dataCorte)}`, value: money(saldoAcumulado), hint: `${money(totalEntradasAcumuladas)} − ${money(totalSaidasAcumuladas)}` },
        ]}
      />

      <FinanceChartsRow>
        <FinanceChartCol>
          <PlanoContasChart title="Entradas por plano de contas" data={groupByPlano(entradas)} tone="entrada" emptyText="Sem entradas recebidas neste mês." />
        </FinanceChartCol>
        <FinanceChartCol>
          <PlanoContasChart title="Saídas por plano de contas" data={groupByPlano(saidas)} tone="saida" emptyText="Sem saídas pagas neste mês." />
        </FinanceChartCol>
      </FinanceChartsRow>

      <FormCard title="Movimentos realizados no mês">
        <ValueTable
          rows={detalhamento}
          empty="Nenhuma entrada ou saída foi baixada neste mês."
          scrollX={760}
          columns={[
            { title: "Data", key: "data" },
            { title: "Descrição", key: "descricao" },
            { title: "Plano de contas", key: "plano" },
            { title: "Entrada", key: "entrada", align: "right", format: "money", tone: "ok" },
            { title: "Saída", key: "saida", align: "right", format: "money", tone: "danger" },
          ]}
        />
      </FormCard>
    </ModuleFrame>
  );
}
