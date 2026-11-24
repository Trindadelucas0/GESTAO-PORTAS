import { ModuleFrame, FormCard, KpiStrip } from "@/components/ModuleFrame";
import { ValueTable } from "@/components/ui/ValueTable";
import { FluxoPeriodControl } from "@/components/modules/financeiro/FinanceiroPeriodControls";
import { FinanceHero, FinanceiroNav, FluxoEvolutionChart } from "@/components/modules/financeiro/FinanceiroDashboard";
import { prisma } from "@/models/db/prisma";
import { dateKey, formatDateBr, parseDateKey, periodRange, saldoAberto } from "@/lib/financeiro";
import { money } from "@/lib/utils";

export default async function FluxoCaixaPage({
  searchParams,
}: {
  searchParams?: Promise<{ periodo?: string; data?: string }>;
}) {
  const sp = (await searchParams) || {};
  const periodo = (sp.periodo === "dia" || sp.periodo === "semana" ? sp.periodo : "mes") as "dia" | "semana" | "mes";
  const dataReferencia = parseDateKey(sp.data);
  const data = dateKey(dataReferencia);
  const { start, end } = periodRange(periodo, dataReferencia);

  const [baixasRaw, titulosRaw, contasCaixa, baixasAnterioresRaw] = await Promise.all([
    prisma.baixaFinanceira.findMany({
      where: { pagoEm: { gte: start, lte: end }, estornadoEm: null },
      include: { conta: { select: { tipo: true, descricao: true, categoria: { select: { nome: true, impactaResultado: true } } } } },
      orderBy: { pagoEm: "asc" },
    }),
    prisma.contaFinanceira.findMany({
      where: { status: "pendente", vencimento: { gte: start, lte: end } },
      include: { categoria: { select: { nome: true, impactaResultado: true } } },
      orderBy: { vencimento: "asc" },
    }),
    prisma.contaCaixa.findMany({ where: { ativo: true } }),
    prisma.baixaFinanceira.findMany({
      where: { pagoEm: { lt: start }, estornadoEm: null },
      include: { conta: { select: { tipo: true, categoria: { select: { impactaResultado: true } } } } },
    }),
  ]);

  const baixas = baixasRaw.filter((baixa) => baixa.conta.categoria?.impactaResultado !== false);
  const titulosPendentes = titulosRaw.filter((titulo) => titulo.categoria?.impactaResultado !== false);
  const baixasAnteriores = baixasAnterioresRaw.filter((baixa) => baixa.conta.categoria?.impactaResultado !== false);

  let saldoInicial = contasCaixa.reduce((soma, conta) => soma + conta.saldoInicial, 0);
  for (const baixa of baixasAnteriores) saldoInicial += baixa.conta.tipo === "receber" ? baixa.valor : -baixa.valor;
  saldoInicial = Math.round(saldoInicial * 100) / 100;

  const entradas = baixas.filter((baixa) => baixa.conta.tipo === "receber").reduce((soma, baixa) => soma + baixa.valor, 0);
  const saidas = baixas.filter((baixa) => baixa.conta.tipo === "pagar").reduce((soma, baixa) => soma + baixa.valor, 0);
  const saldoRealizado = Math.round((saldoInicial + entradas - saidas) * 100) / 100;
  const projEntradas = titulosPendentes.filter((titulo) => titulo.tipo === "receber").reduce((soma, titulo) => soma + saldoAberto(titulo), 0);
  const projSaidas = titulosPendentes.filter((titulo) => titulo.tipo === "pagar").reduce((soma, titulo) => soma + saldoAberto(titulo), 0);
  const saldoProjetado = Math.round((saldoRealizado + projEntradas - projSaidas) * 100) / 100;

  const realizadoRows = baixas.map((baixa) => ({
    key: baixa.id,
    data: formatDateBr(baixa.pagoEm),
    descricao: baixa.conta.descricao,
    plano: baixa.conta.categoria?.nome || "Não classificado",
    entradas: baixa.conta.tipo === "receber" ? baixa.valor : null,
    saidas: baixa.conta.tipo === "pagar" ? baixa.valor : null,
  }));

  const projecaoRows = titulosPendentes.map((titulo) => ({
    key: titulo.id,
    vencimento: formatDateBr(titulo.vencimento),
    descricao: titulo.descricao,
    plano: titulo.categoria?.nome || "Não classificado",
    receber: titulo.tipo === "receber" ? saldoAberto(titulo) : null,
    pagar: titulo.tipo === "pagar" ? saldoAberto(titulo) : null,
  }));

  const realizadoDia = new Map<string, number>();
  const previstoDia = new Map<string, number>();
  for (const baixa of baixas) {
    const key = dateKey(baixa.pagoEm);
    realizadoDia.set(key, (realizadoDia.get(key) || 0) + (baixa.conta.tipo === "receber" ? baixa.valor : -baixa.valor));
  }
  for (const titulo of titulosPendentes) {
    if (!titulo.vencimento) continue;
    const key = dateKey(titulo.vencimento);
    previstoDia.set(key, (previstoDia.get(key) || 0) + (titulo.tipo === "receber" ? saldoAberto(titulo) : -saldoAberto(titulo)));
  }

  let realizadoAcumulado = saldoInicial;
  let previstoAcumulado = saldoInicial;
  const chartData: { data: string; realizado: number; previsto: number }[] = [];
  for (let cursor = new Date(start); cursor <= end; cursor.setDate(cursor.getDate() + 1)) {
    const key = dateKey(cursor);
    const movimentoRealizado = realizadoDia.get(key) || 0;
    realizadoAcumulado += movimentoRealizado;
    previstoAcumulado += movimentoRealizado + (previstoDia.get(key) || 0);
    chartData.push({ data: formatDateBr(cursor), realizado: Math.round(realizadoAcumulado * 100) / 100, previsto: Math.round(previstoAcumulado * 100) / 100 });
  }

  const intervalo = periodo === "dia"
    ? `Dia ${formatDateBr(start)}`
    : periodo === "semana"
      ? `Semana de ${formatDateBr(start)} a ${formatDateBr(end)}`
      : `Mês completo: ${formatDateBr(start)} a ${formatDateBr(end)}`;

  return (
    <ModuleFrame title="Fluxo de caixa" subtitle="Veja separadamente o que já aconteceu e o que ainda está previsto.">
      <FinanceiroNav active="fluxo" />
      <FluxoPeriodControl periodo={periodo} data={data} intervalo={intervalo} />

      <FinanceHero
        eyebrow={`Saldo previsto no fim do período · ${intervalo}`}
        value={money(saldoProjetado)}
        description={`Saldo realizado ${money(saldoRealizado)} + a receber ${money(projEntradas)} − a pagar ${money(projSaidas)}.`}
        tags={[
          { label: `Saldo no início: ${money(saldoInicial)}` },
          {
            label: titulosPendentes.length ? `${titulosPendentes.length} título(s) previsto(s)` : "Sem títulos pendentes",
            tone: titulosPendentes.length ? "warn" : "ok",
          },
        ]}
      />

      <KpiStrip
        items={[
          { label: "Saldo no início", value: money(saldoInicial), hint: `antes de ${formatDateBr(start)}` },
          { label: "Entradas recebidas", value: money(entradas), hint: "já realizadas", tone: "ok" },
          { label: "Saídas pagas", value: money(saidas), hint: "já realizadas", tone: "danger" },
          { label: "Ainda a receber", value: money(projEntradas), hint: "títulos pendentes" },
          { label: "Ainda a pagar", value: money(projSaidas), hint: "títulos pendentes", tone: projSaidas > 0 ? "danger" : undefined },
        ]}
      />

      <FluxoEvolutionChart data={chartData} />

      <FormCard title="O que já aconteceu" extra={`${realizadoRows.length} movimento(s)`}>
        <ValueTable
          rows={realizadoRows}
          empty="Nenhuma entrada ou saída foi realizada neste período."
          scrollX={820}
          columns={[
            { title: "Data", key: "data" },
            { title: "Descrição", key: "descricao" },
            { title: "Plano de contas", key: "plano" },
            { title: "Entradas", key: "entradas", align: "right", format: "money", tone: "ok" },
            { title: "Saídas", key: "saidas", align: "right", format: "money", tone: "danger" },
          ]}
        />
      </FormCard>

      <FormCard title="O que ainda vai vencer" extra={`${projecaoRows.length} título(s)`}>
        <ValueTable
          rows={projecaoRows}
          empty="Nenhum título pendente vence neste período."
          scrollX={820}
          columns={[
            { title: "Vencimento", key: "vencimento" },
            { title: "Descrição", key: "descricao" },
            { title: "Plano de contas", key: "plano" },
            { title: "A receber", key: "receber", align: "right", format: "money", tone: "ok" },
            { title: "A pagar", key: "pagar", align: "right", format: "money", tone: "danger" },
          ]}
        />
      </FormCard>
    </ModuleFrame>
  );
}
