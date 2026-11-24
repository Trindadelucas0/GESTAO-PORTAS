import { Button, DownloadOutlined } from "@/components/ui/antd";
import { ModuleFrame, KpiStrip } from "@/components/ModuleFrame";
import { TitulosTable, type TituloRow } from "@/components/modules/financeiro/TitulosTable";
import { prisma } from "@/models/db/prisma";
import {
  actionBaixarTitulo,
  actionExcluirTitulo,
  actionLancarReceber,
  actionEstornarBaixa,
} from "@/models/services/financeiroActions";
import {
  formatDateBr,
  isTituloVencido,
  labelStatusTitulo,
  saldoAberto,
  todayIsoDate,
} from "@/lib/financeiro";
import { money } from "@/lib/utils";
import { LancarRapidoButtons } from "@/components/modules/financeiro/LancarRapido";
import { NovoTituloButton } from "@/components/modules/financeiro/NovoTituloButton";
import { FilterForm } from "@/components/patterns/FilterForm";
import { FinanceHero, FinanceiroNav, PlanoContasChart } from "@/components/modules/financeiro/FinanceiroDashboard";

function toneStatus(st: string) {
  if (st === "atrasado" || st === "vencido") return "danger" as const;
  if (st === "recebido" || st === "pago") return "ok" as const;
  return "warn" as const;
}

export default async function ReceberPage({
  searchParams,
}: {
  searchParams?: Promise<{ status?: string; categoria?: string; q?: string; hoje?: string; novo?: string }>;
}) {
  const sp = (await searchParams) || {};
  const [list, clientes, categorias, contasCaixa] = await Promise.all([
    prisma.contaFinanceira.findMany({
      where: { tipo: "receber" },
      orderBy: [{ vencimento: "asc" }, { createdAt: "desc" }],
      include: { categoria: true, cliente: true, baixas: { include: { contaCaixa: true }, orderBy: { pagoEm: "desc" } } },
    }),
    prisma.cliente.findMany({ orderBy: { nome: "asc" } }),
    prisma.categoriaFinanceira.findMany({
      where: { ativo: true, impactaResultado: true, OR: [{ tipo: "entrada" }, { tipo: "ambos" }] },
      orderBy: { nome: "asc" },
    }),
    prisma.contaCaixa.findMany({ where: { ativo: true }, orderBy: { nome: "asc" } }),
  ]);

  const q = (sp.q || "").trim().toLowerCase();
  const hoje = todayIsoDate();
  let filtered = list;
  if (sp.status === "pendente")
    filtered = list.filter((c) => c.status === "pendente" && !isTituloVencido(c));
  if (sp.status === "pago") filtered = list.filter((c) => c.status === "pago");
  if (sp.status === "vencido") filtered = list.filter(isTituloVencido);
  if (sp.status === "hoje") filtered = list.filter((c) => c.status !== "pago" && c.vencimento?.toISOString().slice(0, 10) === hoje);
  if (sp.hoje === "1") {
    filtered = list.filter((c) => {
      if (c.status === "pago" || !c.vencimento) return false;
      return c.vencimento.toISOString().slice(0, 10) === hoje;
    });
  }
  if (q) {
    filtered = filtered.filter(
      (c) =>
        c.descricao.toLowerCase().includes(q) ||
        c.formaPagamento.toLowerCase().includes(q) ||
        (c.cliente?.nome || "").toLowerCase().includes(q)
    );
  }
  if (sp.categoria) filtered = filtered.filter((c) => c.categoriaId === sp.categoria);

  const aberto = list.filter((c) => c.status !== "pago");
  const totalAberto = aberto.reduce((s, c) => s + saldoAberto(c), 0);
  const vencidos = list.filter(isTituloVencido);
  const totalVencido = vencidos.reduce((s, c) => s + saldoAberto(c), 0);
  const recebidos = list.filter((c) => c.status === "pago");
  const totalRecebido = recebidos.reduce((s, c) => s + c.valor, 0);
  const em30 = new Date();
  em30.setDate(em30.getDate() + 30);
  const proximos = aberto.filter((c) => c.vencimento && c.vencimento <= em30 && !isTituloVencido(c));
  const totalProximos = proximos.reduce((s, c) => s + saldoAberto(c), 0);
  const planoMap = new Map<string, number>();
  for (const conta of aberto) {
    const nome = conta.categoria?.nome || "Sem plano de contas";
    planoMap.set(nome, (planoMap.get(nome) || 0) + saldoAberto(conta));
  }
  const porPlano = [...planoMap.entries()].map(([nome, valor]) => ({ nome, valor }));

  const rows: TituloRow[] = filtered.map((c) => {
    const st = labelStatusTitulo("receber", c);
    return {
      id: c.id,
      descricao: c.descricao,
      pessoaNome: c.cliente?.nome || "Sem cliente",
      categoriaNome: c.categoria?.nome ?? null,
      vencimentoLabel: formatDateBr(c.vencimento),
      formaPagamento: c.formaPagamento,
      valor: c.valor,
      aberto: saldoAberto(c),
      statusLabel: st,
      tone: toneStatus(st),
      pago: c.status === "pago",
      pagoEmLabel: c.pagoEm ? formatDateBr(c.pagoEm) : null,
      baixas: c.baixas.map((b) => ({ id: b.id, operacaoId: b.operacaoId, valor: b.valor, formaPagamento: b.formaPagamento, contaNome: b.contaCaixa?.nome || "Sem conta", pagoEmLabel: formatDateBr(b.pagoEm), estornado: Boolean(b.estornadoEm), estornoMotivo: b.estornoMotivo })),
    };
  });

  return (
    <ModuleFrame
      title="Contas a receber"
      subtitle="Títulos de clientes — gerados na aprovação de proposta ou lançamento manual."
      actions={
        <>
          <NovoTituloButton
            tipo="receber"
            clientes={clientes.map((c) => ({ id: c.id, nome: c.nome }))}
            categorias={categorias.map((c) => ({ id: c.id, nome: c.nome, tipo: c.tipo, descricaoUso: c.descricaoUso }))}
            action={actionLancarReceber}
            initialOpen={sp.novo === "1"}
          />
          <LancarRapidoButtons
            categorias={categorias.map((c) => ({ id: c.id, nome: c.nome, tipo: c.tipo, descricaoUso: c.descricaoUso }))}
            contasCaixa={contasCaixa.map((c) => ({ id: c.id, nome: c.nome }))}
            clientes={clientes.map((c) => ({ id: c.id, nome: c.nome }))}
            defaultTipo="receber"
            showBoth={false}
          />
          <Button icon={<DownloadOutlined />} href="/api/export?kind=financeiro&tipo=receber">
            Exportar Excel
          </Button>
        </>
      }
    >
      <FinanceiroNav active="receber" />

      <FinanceHero
        eyebrow="Valores que os clientes ainda devem"
        value={money(totalAberto)}
        description={`${aberto.length} título(s) em aberto. Recebimentos parciais já foram descontados.`}
        tags={vencidos.length ? [{ label: `${vencidos.length} vencido(s) · ${money(totalVencido)}`, tone: "danger" }] : [{ label: "Nenhum recebimento vencido", tone: "ok" }]}
      />

      <KpiStrip
        items={[
          {
            label: "Em aberto",
            value: money(totalAberto),
            hint: `${aberto.length} títulos`,
            href: "/financeiro/receber?status=pendente",
          },
          {
            label: "Vencidos",
            value: money(totalVencido),
            hint: `${vencidos.length} atrasados`,
            href: "/financeiro/receber?status=vencido",
            tone: totalVencido > 0 ? "danger" : undefined,
          },
          { label: "Próx. 30 dias", value: money(totalProximos), hint: `${proximos.length} a vencer` },
          {
            label: "Já recebidos",
            value: money(totalRecebido),
            hint: `${recebidos.length} baixados`,
            href: "/financeiro/receber?status=pago",
            tone: "ok",
          },
        ]}
      />

      <PlanoContasChart title="Em aberto por plano de contas" data={porPlano} tone="entrada" emptyText="Nenhum valor a receber em aberto." />

      <div style={{ marginTop: 20 }}>
        <FilterForm
          basePath="/financeiro/receber"
          searchValue={sp.q || ""}
          searchPlaceholder="Buscar cliente, descrição ou forma…"
          selects={[
            { name: "status", value: sp.status || (sp.hoje === "1" ? "hoje" : ""), options: [
              { value: "", label: "Todos os status" }, { value: "pendente", label: "Pendentes" },
              { value: "vencido", label: "Atrasados" }, { value: "pago", label: "Recebidos" }, { value: "hoje", label: "Vencem hoje" },
            ] },
            { name: "categoria", value: sp.categoria || "", width: 230, options: [
              { value: "", label: "Todo o plano de contas" }, ...categorias.map((c) => ({ value: c.id, label: c.nome })),
            ] },
          ]}
        />
      </div>

      <TitulosTable
        tipo="receber"
        rows={rows}
        contasCaixa={contasCaixa.map((c) => ({ id: c.id, nome: c.nome }))}
        baixar={actionBaixarTitulo}
        excluir={actionExcluirTitulo}
        estornar={actionEstornarBaixa}
        empty="Nenhum título neste filtro. Aprove uma proposta em Gestão ou use Novo título a receber."
      />
    </ModuleFrame>
  );
}
