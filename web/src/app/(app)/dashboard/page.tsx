import Link from "next/link";
import { Card, Flex, Space, Tag, Text, Title, Button } from "@/components/ui/antd";
import { readSession } from "@/lib/auth";
import { PageHeader } from "@/components/patterns";
import { KpiStrip } from "@/components/ModuleFrame";
import { money } from "@/lib/utils";
import { DashboardCharts } from "@/components/modules/dashboard/DashboardCharts";
import { DashboardLists } from "@/components/modules/dashboard/DashboardLists";
import { LancarRapidoButtons } from "@/components/modules/financeiro/LancarRapido";
import { getDashboardMetrics } from "@/models/services/dashboardMetrics";
import { prisma } from "@/models/db/prisma";
import { APP_NAME } from "@/components/Brand";


export default async function DashboardPage() {
  const session = await readSession();
  const m = await getDashboardMetrics();
  const empresa = await prisma.empresaConfig.findUnique({ where: { id: 1 } });

  const nome = session?.name.split(" ")[0] || "equipe";
  const oficina = empresa?.nome || APP_NAME;

  return (
    <div className="page-enter">
      <PageHeader
        title={`Olá, ${nome}`}
        subtitle={`${oficina} — visão gerencial, caixa e operação.`}
        actions={
          <>
            <LancarRapidoButtons
              categorias={m.categorias
                .filter((c) => c.impactaResultado)
                .map((c) => ({ id: c.id, nome: c.nome, tipo: c.tipo, descricaoUso: c.descricaoUso }))}
              contasCaixa={m.contasCaixa.map((c) => ({ id: c.id, nome: c.nome }))}
              clientes={m.clientes.map((c) => ({ id: c.id, nome: c.nome }))}
              fornecedores={m.fornecedores.map((f) => ({ id: f.id, nome: f.nome }))}
            />
            <Link href="/gestao">
              <Button>Gestão</Button>
            </Link>
            <Link href="/propostas/nova">
              <Button type="primary">Nova proposta</Button>
            </Link>
          </>
        }
      />

      <Card
        style={{
          marginBottom: 20,
          borderColor: "rgba(198,40,40,0.35)",
          background: "linear-gradient(135deg, #fff 55%, rgba(198,40,40,0.08) 100%)",
        }}
      >
        <Flex wrap align="flex-end" justify="space-between" gap={16}>
          <div>
            <Text type="secondary" style={{ fontSize: 12, textTransform: "uppercase", letterSpacing: "0.05em" }}>
              Caixa em aberto (líquido)
            </Text>
            <Title level={2} style={{ margin: "4px 0", color: "var(--brand-red)" }} className="tabular">
              {money(m.saldoLiquido)}
            </Title>
            <Text type="secondary">
              Receber {money(m.receberAberto)} − Pagar {money(m.pagarAberto)}
            </Text>
          </div>
          <Space wrap>
            {m.vencidosTotal > 0 ? (
              <Link href="/financeiro/receber?status=vencido">
                <Tag color="red" style={{ padding: "4px 12px", fontSize: 13 }}>
                  Vencidos {money(m.vencidosTotal)}
                </Tag>
              </Link>
            ) : (
              <Tag color="green" style={{ padding: "4px 12px", fontSize: 13 }}>
                Sem títulos vencidos
              </Tag>
            )}
            <Link href="/financeiro/contas">
              <Tag style={{ padding: "4px 12px", fontSize: 13 }}>Saldo contas {money(m.saldoAtual)}</Tag>
            </Link>
          </Space>
        </Flex>
      </Card>

      <KpiStrip
        items={[
          {
            label: "Saldo atual",
            value: money(m.saldoAtual),
            href: "/financeiro/contas",
            hint: "caixa + bancos",
          },
          {
            label: "A pagar hoje",
            value: money(m.totalPagarHoje),
            href: "/financeiro/pagar?hoje=1",
            hint: `${m.qtdPagarHoje} título(s)`,
          },
          {
            label: "A receber hoje",
            value: money(m.totalReceberHoje),
            href: "/financeiro/receber?hoje=1",
            hint: `${m.qtdReceberHoje} título(s)`,
          },
          {
            label: "Vendas no mês",
            value: money(m.vendasMesValor),
            href: "/vendas",
            hint: `Ticket méd. ${money(m.ticketMedio)}`,
          },
        ]}
      />

      <KpiStrip
        items={[
          {
            label: "Propostas abertas",
            value: m.propostasAbertas,
            href: "/propostas",
            hint: `${m.taxaAprovacao.toFixed(0)}% aprovadas`,
          },
          { label: "OFs abertas", value: m.ofsAbertas, href: "/producao" },
          {
            label: "A receber",
            value: money(m.receberAberto),
            href: "/financeiro/receber",
            hint: m.receberVencidos > 0 ? `Vencido ${money(m.receberVencidos)}` : "em aberto",
            tone: m.receberVencidos > 0 ? "danger" : undefined,
          },
          {
            label: "A pagar",
            value: money(m.pagarAberto),
            href: "/financeiro/pagar",
            hint: m.pagarVencidos > 0 ? `Vencido ${money(m.pagarVencidos)}` : "em aberto",
            tone: m.pagarVencidos > 0 ? "danger" : undefined,
          },
          {
            label: "Estoque crítico",
            value: m.baixoEstoqueCount,
            href: "/estoque",
            hint: `${m.estoqueItens} itens`,
            tone: m.baixoEstoqueCount > 0 ? "warn" : undefined,
          },
          ...(m.meta
            ? [
                {
                  label: "Meta",
                  value: `${m.meta.progressoPct.toFixed(0)}%`,
                  href: "/financeiro/metas",
                  hint: m.meta.titulo,
                },
              ]
            : []),
        ]}
      />

      <DashboardCharts
        faturamentoMensal={m.faturamentoMensal}
        caixaComparativo={m.caixaComparativo}
        propostasPorStatus={m.propostasPorStatus}
        ofsPorStatus={m.ofsPorStatus}
      />

      <DashboardLists
        propostas={m.recentPropostas}
        ofs={m.recentOfs}
        vencidos={m.alertasVencidos}
        estoque={m.alertasEstoque}
      />
    </div>
  );
}
