import { Button, DownloadOutlined } from "@/components/ui/antd";
import { ModuleFrame, FormCard, KpiStrip } from "@/components/ModuleFrame";
import { ValueTable } from "@/components/ui/ValueTable";
import { RelatorioPeriodControl } from "@/components/modules/financeiro/FinanceiroPeriodControls";
import { DreStatement } from "@/components/modules/financeiro/DreStatement";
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
import { dreGrupoLabel, montarDre } from "@/lib/dre";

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
            categoria: { select: { nome: true, impactaResultado: true, grupoDre: true } },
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

  const dre = montarDre(baixas.map((baixa) => ({
    valor: baixa.valor,
    tipo: baixa.conta.tipo as "receber" | "pagar",
    categoriaNome: baixa.conta.categoria?.nome || null,
    grupoDre: baixa.conta.categoria?.grupoDre || null,
  })));
  const baixasDre = baixas.filter((baixa) => baixa.conta.categoria?.grupoDre && baixa.conta.categoria.grupoDre !== "fora_dre");
  const entradas = baixasDre.filter((baixa) => baixa.conta.tipo === "receber");
  const saidas = baixasDre.filter((baixa) => baixa.conta.tipo === "pagar");
  const totalEntradasAcumuladas = entradasAcumuladas.filter((baixa) => baixa.conta.categoria?.impactaResultado !== false).reduce((soma, baixa) => soma + baixa.valor, 0);
  const totalSaidasAcumuladas = saidasAcumuladas.filter((baixa) => baixa.conta.categoria?.impactaResultado !== false).reduce((soma, baixa) => soma + baixa.valor, 0);
  const saldoAcumulado = Math.round((totalEntradasAcumuladas - totalSaidasAcumuladas) * 100) / 100;

  function groupByPlano(items: typeof baixas) {
    const map = new Map<string, number>();
    for (const baixa of items) {
      const nome = baixa.conta.categoria?.nome || "Sem plano de contas";
      map.set(nome, (map.get(nome) || 0) + baixa.valor);
    }
    return [...map.entries()].map(([nome, valor]) => ({ nome, valor }));
  }

  const detalhamento = baixas.map((baixa) => ({
    key: baixa.id,
    data: formatDateBr(baixa.pagoEm),
    descricao: baixa.conta.descricao,
    plano: baixa.conta.categoria?.nome || "Não classificado",
    grupoDre: dreGrupoLabel(baixa.conta.categoria?.grupoDre),
    entrada: baixa.conta.tipo === "receber" ? baixa.valor : null,
    saida: baixa.conta.tipo === "pagar" ? baixa.valor : null,
  }));

  return (
    <ModuleFrame
      title="DRE e relatórios financeiros"
      subtitle="Acompanhe receita, custos, despesas e lucro pelos valores efetivamente recebidos e pagos."
      actions={
        <Button icon={<DownloadOutlined />} href={`/api/export?kind=financeiro&mes=${mes}`}>
          Exportar DRE
        </Button>
      }
    >
      <FinanceiroNav active="relatorios" />
      <RelatorioPeriodControl mes={mes} ate={ate} />

      <FinanceHero
        eyebrow={`Lucro ou prejuízo de ${label} · valores realizados`}
        value={money(dre.resultadoLiquido)}
        description={`De ${formatDateBr(start)} a ${formatDateBr(end)}, a receita líquida foi ${money(dre.receitaLiquida)} e o lucro bruto foi ${money(dre.lucroBruto)}.`}
        tags={[
          { label: `Saldo financeiro acumulado até ${formatDateBr(dataCorte)}: ${money(saldoAcumulado)}`, tone: saldoAcumulado < 0 ? "danger" : "ok" },
          ...(dre.totalNaoClassificado > 0 ? [{ label: `${money(dre.totalNaoClassificado)} a classificar`, tone: "warn" as const }] : []),
        ]}
      />

      <KpiStrip
        items={[
          { label: "Receita bruta", value: money(dre.receitaBruta), hint: "recebimentos classificados", tone: "ok" },
          { label: "Receita líquida", value: money(dre.receitaLiquida), hint: "receita menos deduções" },
          { label: "Lucro bruto", value: money(dre.lucroBruto), hint: "receita líquida menos CMV", tone: dre.lucroBruto < 0 ? "danger" : "ok" },
          { label: "Resultado líquido", value: money(dre.resultadoLiquido), hint: dre.totalNaoClassificado > 0 ? "incompleto: há valores a classificar" : "DRE classificada", tone: dre.resultadoLiquido < 0 ? "danger" : "ok" },
        ]}
      />

      <DreStatement dre={dre} periodo={label} />

      <FinanceChartsRow>
        <FinanceChartCol>
          <PlanoContasChart title="Receitas por plano de contas na DRE" data={groupByPlano(entradas)} tone="entrada" emptyText="Sem receitas classificadas na DRE neste mês." />
        </FinanceChartCol>
        <FinanceChartCol>
          <PlanoContasChart title="Custos e despesas por plano de contas" data={groupByPlano(saidas)} tone="saida" emptyText="Sem custos ou despesas classificados na DRE neste mês." />
        </FinanceChartCol>
      </FinanceChartsRow>

      <FormCard title="Conferência dos movimentos realizados no mês">
        <ValueTable
          rows={detalhamento}
          empty="Nenhuma entrada ou saída foi baixada neste mês."
          scrollX={920}
          columns={[
            { title: "Data", key: "data" },
            { title: "Descrição", key: "descricao" },
            { title: "Plano de contas", key: "plano" },
            { title: "Grupo DRE", key: "grupoDre", width: 190 },
            { title: "Entrada", key: "entrada", align: "right", format: "money", tone: "ok" },
            { title: "Saída", key: "saida", align: "right", format: "money", tone: "danger" },
          ]}
        />
      </FormCard>
    </ModuleFrame>
  );
}
