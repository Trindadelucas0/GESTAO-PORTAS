import Link from "next/link";
import { Button, Flex, Input, Space, DownloadOutlined, SearchOutlined } from "@/components/ui/antd";
import { ModuleFrame, KpiStrip, QuickLinks } from "@/components/ModuleFrame";
import { TitulosTable, type TituloRow } from "@/components/modules/financeiro/TitulosTable";
import { prisma } from "@/models/db/prisma";
import { saldoGrupo } from "@/models/services/criarContasPagar";
import {
  actionBaixarTitulo,
  actionExcluirTitulo,
  actionLancarPagar,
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

function toneStatus(st: string) {
  if (st === "atrasado" || st === "vencido") return "danger" as const;
  if (st === "pago") return "ok" as const;
  return "warn" as const;
}

const FILTROS = [
  { href: "/financeiro/pagar", label: "Todos", key: "" },
  { href: "/financeiro/pagar?status=pendente", label: "Pendentes", key: "pendente" },
  { href: "/financeiro/pagar?status=vencido", label: "Atrasados", key: "vencido" },
  { href: "/financeiro/pagar?status=pago", label: "Pagos", key: "pago" },
  { href: "/financeiro/pagar?hoje=1", label: "Hoje", key: "hoje" },
];

export default async function PagarPage({
  searchParams,
}: {
  searchParams?: Promise<{ status?: string; grupo?: string; q?: string; hoje?: string; novo?: string }>;
}) {
  const sp = (await searchParams) || {};
  const [list, fornecedores, categorias, contasCaixa] = await Promise.all([
    prisma.contaFinanceira.findMany({
      where: { tipo: "pagar" },
      orderBy: [{ vencimento: "asc" }, { createdAt: "desc" }],
      include: { categoria: true, baixas: { include: { contaCaixa: true }, orderBy: { pagoEm: "desc" } } },
    }),
    prisma.cadastroPessoa.findMany({ where: { tipo: "fornecedor" }, orderBy: { nome: "asc" } }),
    prisma.categoriaFinanceira.findMany({
      where: { ativo: true, OR: [{ tipo: "saida" }, { tipo: "ambos" }] },
      orderBy: { nome: "asc" },
    }),
    prisma.contaCaixa.findMany({ where: { ativo: true }, orderBy: { nome: "asc" } }),
  ]);

  const fornecedorMap = Object.fromEntries(fornecedores.map((f) => [f.id, f.nome]));
  const q = (sp.q || "").trim().toLowerCase();
  const hoje = todayIsoDate();

  let filtered = list;
  if (sp.status === "pendente")
    filtered = list.filter((c) => c.status === "pendente" && !isTituloVencido(c));
  if (sp.status === "pago") filtered = list.filter((c) => c.status === "pago");
  if (sp.status === "vencido") filtered = list.filter(isTituloVencido);
  if (sp.grupo) filtered = list.filter((c) => c.grupoId === sp.grupo);
  if (sp.hoje === "1") {
    filtered = list.filter((c) => {
      if (c.status === "pago" || !c.vencimento) return false;
      return c.vencimento.toISOString().slice(0, 10) === hoje;
    });
  }
  if (q) {
    filtered = filtered.filter((c) => {
      const forn = c.fornecedorId ? fornecedorMap[c.fornecedorId] || "" : "";
      return (
        c.descricao.toLowerCase().includes(q) ||
        forn.toLowerCase().includes(q) ||
        c.formaPagamento.toLowerCase().includes(q)
      );
    });
  }

  const aberto = list.filter((c) => c.status !== "pago");
  const totalAberto = aberto.reduce((s, c) => s + saldoAberto(c), 0);
  const vencidos = list.filter(isTituloVencido);
  const totalVencido = vencidos.reduce((s, c) => s + saldoAberto(c), 0);
  const pagos = list.filter((c) => c.status === "pago");
  const totalPago = pagos.reduce((s, c) => s + c.valor, 0);
  const em30 = new Date();
  em30.setDate(em30.getDate() + 30);
  const proximos = aberto.filter((c) => c.vencimento && c.vencimento <= em30 && !isTituloVencido(c));
  const totalProximos = proximos.reduce((s, c) => s + saldoAberto(c), 0);

  const grupos = new Map<string, typeof list>();
  for (const c of list) {
    if (!c.grupoId) continue;
    const arr = grupos.get(c.grupoId) || [];
    arr.push(c);
    grupos.set(c.grupoId, arr);
  }

  const rows: TituloRow[] = filtered.map((c) => {
    const grupo = c.grupoId ? grupos.get(c.grupoId) : null;
    const saldo = grupo ? saldoGrupo(grupo) : null;
    const st = labelStatusTitulo("pagar", c);
    return {
      id: c.id,
      descricao: c.descricao,
      pessoaNome: c.fornecedorId ? fornecedorMap[c.fornecedorId] || "—" : "—",
      categoriaNome: c.categoria?.nome ?? null,
      vencimentoLabel: formatDateBr(c.vencimento),
      formaPagamento: c.formaPagamento,
      valor: c.valor,
      aberto: saldoAberto(c),
      statusLabel: st,
      tone: toneStatus(st),
      pago: c.status === "pago",
      pagoEmLabel: c.pagoEm ? formatDateBr(c.pagoEm) : null,
      parcelaLabel: c.parcelaN && c.parcelaTotal ? `${c.parcelaN}/${c.parcelaTotal}` : undefined,
      documentoTipo: c.documentoTipo,
      documentoRef: c.documentoRef,
      grupoId: c.grupoId,
      grupoInfo: saldo ? `faltam ${saldo.faltantes}/${saldo.totalParcelas}` : null,
      baixas: c.baixas.map((b) => ({ id: b.id, operacaoId: b.operacaoId, valor: b.valor, formaPagamento: b.formaPagamento, contaNome: b.contaCaixa?.nome || "Sem conta", pagoEmLabel: formatDateBr(b.pagoEm), estornado: Boolean(b.estornadoEm), estornoMotivo: b.estornoMotivo })),
    };
  });

  const filtroAtivo = sp.hoje === "1" ? "hoje" : sp.status || "";

  return (
    <ModuleFrame
      title="Contas a pagar"
      subtitle="Obrigações com fornecedores — compras, parcelas, boletos e baixas."
      actions={
        <>
          <NovoTituloButton
            tipo="pagar"
            fornecedores={fornecedores.map((f) => ({ id: f.id, nome: f.nome }))}
            categorias={categorias.map((c) => ({ id: c.id, nome: c.nome }))}
            action={actionLancarPagar}
            initialOpen={sp.novo === "1"}
          />
          <LancarRapidoButtons
            categorias={categorias.map((c) => ({ id: c.id, nome: c.nome }))}
            contasCaixa={contasCaixa.map((c) => ({ id: c.id, nome: c.nome }))}
            fornecedores={fornecedores.map((f) => ({ id: f.id, nome: f.nome }))}
            defaultTipo="pagar"
            showBoth={false}
          />
          <Button icon={<DownloadOutlined />} href="/api/export?kind=financeiro&tipo=pagar">
            Exportar Excel
          </Button>
        </>
      }
    >
      <QuickLinks
        links={[
          { href: "/compras", label: "Nova compra" },
          { href: "/cadastros/fornecedores", label: "Fornecedores" },
          { href: "/financeiro/receber", label: "Contas a receber" },
          { href: "/financeiro/fluxo", label: "Fluxo de caixa" },
          { href: "/financeiro/contas", label: "Contas / categorias" },
        ]}
      />

      <KpiStrip
        items={[
          {
            label: "Em aberto",
            value: money(totalAberto),
            hint: `${aberto.length} títulos`,
            href: "/financeiro/pagar?status=pendente",
          },
          {
            label: "Vencidos",
            value: money(totalVencido),
            hint: `${vencidos.length} atrasados`,
            href: "/financeiro/pagar?status=vencido",
            tone: totalVencido > 0 ? "danger" : undefined,
          },
          { label: "Próx. 30 dias", value: money(totalProximos), hint: `${proximos.length} a vencer` },
          {
            label: "Já pagos",
            value: money(totalPago),
            hint: `${pagos.length} baixados`,
            href: "/financeiro/pagar?status=pago",
            tone: "ok",
          },
        ]}
      />

      <Flex wrap align="center" gap={12} style={{ marginBottom: 16 }}>
        <form method="get" style={{ display: "flex", gap: 8, flex: 1, minWidth: 240, maxWidth: 420 }}>
          <Input
            name="q"
            defaultValue={sp.q || ""}
            placeholder="Buscar fornecedor, descrição ou forma…"
            prefix={<SearchOutlined />}
          />
          <Button htmlType="submit">Buscar</Button>
        </form>
        <Space wrap size={4}>
          {FILTROS.map((f) => (
            <Link key={f.href} href={f.href}>
              <Button size="small" type={filtroAtivo === f.key ? "primary" : "default"}>
                {f.label}
              </Button>
            </Link>
          ))}
        </Space>
      </Flex>

      <TitulosTable
        tipo="pagar"
        rows={rows}
        contasCaixa={contasCaixa.map((c) => ({ id: c.id, nome: c.nome }))}
        baixar={actionBaixarTitulo}
        excluir={actionExcluirTitulo}
        estornar={actionEstornarBaixa}
        empty="Nenhum título neste filtro. Registre uma compra ou use Novo título a pagar."
      />
    </ModuleFrame>
  );
}
