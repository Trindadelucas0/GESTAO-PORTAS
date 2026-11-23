import Link from "next/link";
import { Button, Col, Row } from "@/components/ui/antd";
import { ModuleFrame, FormCard, KpiStrip, QuickLinks } from "@/components/ModuleFrame";
import { ValueTable } from "@/components/ui/ValueTable";
import { FinanceiroDateControl } from "@/components/modules/financeiro/FinanceiroDateControl";
import { prisma } from "@/models/db/prisma";
import { dateKey, formatDateBr, parseDateKey, periodRange, saldoAberto } from "@/lib/financeiro";
import { money } from "@/lib/utils";

export default async function FluxoCaixaPage({
  searchParams,
}: {
  searchParams?: Promise<{ periodo?: string; data?: string }>;
}) {
  const sp = (await searchParams) || {};
  const periodo = (sp.periodo === "dia" || sp.periodo === "semana" ? sp.periodo : "mes") as
    | "dia"
    | "semana"
    | "mes";
  const dataReferencia = parseDateKey(sp.data);
  const data = dateKey(dataReferencia);
  const { start, end } = periodRange(periodo, dataReferencia);

  const [baixas, titulosPendentes, contasCaixa] = await Promise.all([
    prisma.baixaFinanceira.findMany({
      where: { pagoEm: { gte: start, lte: end }, estornadoEm: null },
      include: { conta: { select: { tipo: true, descricao: true, categoriaId: true } } },
      orderBy: { pagoEm: "asc" },
    }),
    prisma.contaFinanceira.findMany({
      where: { status: "pendente", vencimento: { gte: start, lte: end } },
      orderBy: { vencimento: "asc" },
    }),
    prisma.contaCaixa.findMany({ where: { ativo: true } }),
  ]);

  // Saldo inicial aproximado: soma saldoInicial das contas + baixas anteriores ao período
  const baixasAnteriores = await prisma.baixaFinanceira.findMany({
    where: { pagoEm: { lt: start }, estornadoEm: null },
    include: { conta: { select: { tipo: true } } },
  });
  let saldoInicial = contasCaixa.reduce((s, c) => s + c.saldoInicial, 0);
  for (const b of baixasAnteriores) {
    if (b.conta.tipo === "receber") saldoInicial += b.valor;
    else saldoInicial -= b.valor;
  }
  saldoInicial = Math.round(saldoInicial * 100) / 100;

  const entradas = baixas.filter((b) => b.conta.tipo === "receber").reduce((s, b) => s + b.valor, 0);
  const saidas = baixas.filter((b) => b.conta.tipo === "pagar").reduce((s, b) => s + b.valor, 0);
  const saldoRealizado = Math.round((saldoInicial + entradas - saidas) * 100) / 100;

  const projEntradas = titulosPendentes
    .filter((t) => t.tipo === "receber")
    .reduce((s, t) => s + saldoAberto(t), 0);
  const projSaidas = titulosPendentes
    .filter((t) => t.tipo === "pagar")
    .reduce((s, t) => s + saldoAberto(t), 0);
  const saldoProjetado = Math.round((saldoRealizado + projEntradas - projSaidas) * 100) / 100;

  // Agrupar realizado por dia
  const porDia = new Map<string, { entradas: number; saidas: number }>();
  for (const b of baixas) {
    const key = b.pagoEm.toISOString().slice(0, 10);
    const row = porDia.get(key) || { entradas: 0, saidas: 0 };
    if (b.conta.tipo === "receber") row.entradas += b.valor;
    else row.saidas += b.valor;
    porDia.set(key, row);
  }

  const projPorDia = new Map<string, { receber: number; pagar: number }>();
  for (const t of titulosPendentes) {
    if (!t.vencimento) continue;
    const key = t.vencimento.toISOString().slice(0, 10);
    const row = projPorDia.get(key) || { receber: 0, pagar: 0 };
    if (t.tipo === "receber") row.receber += saldoAberto(t);
    else row.pagar += saldoAberto(t);
    projPorDia.set(key, row);
  }

  const realizadoRows = [...porDia.entries()].map(([dia, v]) => ({
    key: dia,
    data: formatDateBr(new Date(dia + "T12:00:00")),
    entradas: v.entradas,
    saidas: v.saidas,
    liquido: Math.round((v.entradas - v.saidas) * 100) / 100,
  }));

  const projecaoRows = [...projPorDia.entries()].map(([dia, v]) => ({
    key: dia,
    vencimento: formatDateBr(new Date(dia + "T12:00:00")),
    receber: v.receber,
    pagar: v.pagar,
  }));

  const periodoLinks = [
    { href: `/financeiro/fluxo?periodo=dia&data=${data}`, label: "Dia", key: "dia" },
    { href: `/financeiro/fluxo?periodo=semana&data=${data}`, label: "Semana", key: "semana" },
    { href: `/financeiro/fluxo?periodo=mes&data=${data}`, label: "Mês", key: "mes" },
  ];

  return (
    <ModuleFrame
      title="Fluxo de caixa"
      subtitle={`${formatDateBr(start)} — ${formatDateBr(end)}`}
      actions={
        <>
          <FinanceiroDateControl
            label="Data de referência"
            pathname="/financeiro/fluxo"
            value={data}
            params={{ periodo }}
          />
          {periodoLinks.map((p) => (
            <Link key={p.key} href={p.href}>
              <Button type={periodo === p.key ? "primary" : "default"}>{p.label}</Button>
            </Link>
          ))}
        </>
      }
    >
      <QuickLinks
        links={[
          { href: `/financeiro/relatorios?data=${data}`, label: "Relatórios" },
          { href: "/financeiro/contas", label: "Contas" },
          { href: "/financeiro/receber", label: "A receber" },
          { href: "/financeiro/pagar", label: "A pagar" },
        ]}
      />

      <KpiStrip
        items={[
          { label: "Saldo inicial", value: money(saldoInicial) },
          { label: "Entradas", value: money(entradas), tone: "ok" },
          { label: "Saídas", value: money(saidas), tone: "danger" },
          { label: "Saldo realizado", value: money(saldoRealizado) },
          {
            label: "Projeção (pendentes)",
            value: money(saldoProjetado),
            hint: `+${money(projEntradas)} / −${money(projSaidas)}`,
          },
        ]}
      />

      <Row gutter={[16, 16]} align="top">
        <Col xs={24} lg={12}>
          <FormCard title="Realizado no período">
            <ValueTable
              rows={realizadoRows}
              empty="Nenhuma baixa neste período."
              columns={[
                { title: "Data", key: "data" },
                { title: "Entradas", key: "entradas", align: "right", format: "money", tone: "ok" },
                { title: "Saídas", key: "saidas", align: "right", format: "money", tone: "danger" },
                { title: "Líquido", key: "liquido", align: "right", format: "money", strong: true },
              ]}
            />
          </FormCard>
        </Col>

        <Col xs={24} lg={12}>
          <FormCard title="Projeção (títulos a vencer)">
            <ValueTable
              rows={projecaoRows}
              empty="Nenhum título pendente com vencimento no período."
              columns={[
                { title: "Vencimento", key: "vencimento" },
                { title: "A receber", key: "receber", align: "right", format: "money" },
                { title: "A pagar", key: "pagar", align: "right", format: "money" },
              ]}
            />
          </FormCard>
        </Col>
      </Row>
    </ModuleFrame>
  );
}
