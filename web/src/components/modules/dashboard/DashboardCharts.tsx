"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, Col, Empty, Row } from "antd";
import { BRAND, CHART_COLORS } from "@/theme/tokens";
import { money } from "@/lib/utils";

const TOOLTIP_STYLE = {
  borderRadius: 8,
  border: "1px solid var(--border)",
  fontSize: 13,
} as const;

function ChartCard({
  title,
  empty,
  emptyText,
  children,
}: {
  title: string;
  empty: boolean;
  emptyText: string;
  children: React.ReactElement;
}) {
  return (
    <Col xs={24} lg={12}>
      <Card title={title} styles={{ body: { height: 300 } }}>
        {empty ? (
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description={emptyText}
            style={{ paddingTop: 60 }}
          />
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            {children}
          </ResponsiveContainer>
        )}
      </Card>
    </Col>
  );
}

export function DashboardCharts({
  faturamentoMensal,
  caixaComparativo,
  propostasPorStatus,
  ofsPorStatus,
}: {
  faturamentoMensal: { label: string; vendas: number; receber: number; pagar: number }[];
  caixaComparativo: { name: string; valor: number }[];
  propostasPorStatus: { name: string; value: number }[];
  ofsPorStatus: { name: string; value: number }[];
}) {
  const fatEmpty = faturamentoMensal.every((m) => m.vendas === 0 && m.receber === 0 && m.pagar === 0);
  const caixaEmpty = caixaComparativo.every((c) => c.valor === 0);
  const pieEmpty = propostasPorStatus.every((p) => p.value === 0);
  const ofEmpty = ofsPorStatus.every((o) => o.value === 0);

  return (
    <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
      <ChartCard
        title="Faturamento e caixa (6 meses)"
        empty={fatEmpty}
        emptyText="Sem movimento no período. Aprove propostas e registre títulos."
      >
        <AreaChart data={faturamentoMensal} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
          <XAxis dataKey="label" tick={{ fontSize: 12 }} />
          <YAxis
            tick={{ fontSize: 12 }}
            width={56}
            tickFormatter={(v) => `${Math.round(Number(v) / 1000)}k`}
          />
          <Tooltip formatter={(value) => money(Number(value) || 0)} contentStyle={TOOLTIP_STYLE} />
          <Legend />
          <Area
            type="monotone"
            dataKey="vendas"
            name="Vendas"
            stroke={BRAND.red}
            fill="rgba(198,40,40,0.15)"
            strokeWidth={2}
          />
          <Area
            type="monotone"
            dataKey="receber"
            name="Recebido"
            stroke={BRAND.ok}
            fill="rgba(21,128,61,0.12)"
            strokeWidth={2}
          />
          <Area
            type="monotone"
            dataKey="pagar"
            name="Pago"
            stroke={BRAND.graphite}
            fill="rgba(38,38,38,0.10)"
            strokeWidth={2}
          />
        </AreaChart>
      </ChartCard>

      <ChartCard
        title="Aberto agora: receber × pagar"
        empty={caixaEmpty}
        emptyText="Nenhum título em aberto."
      >
        <BarChart data={caixaComparativo} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
          <XAxis dataKey="name" tick={{ fontSize: 12 }} />
          <YAxis
            tick={{ fontSize: 12 }}
            width={56}
            tickFormatter={(v) => `${Math.round(Number(v) / 1000)}k`}
          />
          <Tooltip formatter={(value) => money(Number(value) || 0)} contentStyle={TOOLTIP_STYLE} />
          <Bar dataKey="valor" name="Valor" radius={[6, 6, 0, 0]}>
            {caixaComparativo.map((entry) => (
              <Cell
                key={entry.name}
                fill={
                  entry.name === "Vencidos"
                    ? BRAND.red
                    : entry.name === "A pagar"
                      ? BRAND.graphite
                      : BRAND.ok
                }
              />
            ))}
          </Bar>
        </BarChart>
      </ChartCard>

      <ChartCard
        title="Propostas por status"
        empty={pieEmpty}
        emptyText="Nenhuma proposta cadastrada."
      >
        <PieChart>
          <Pie
            data={propostasPorStatus}
            dataKey="value"
            nameKey="name"
            cx="50%"
            cy="50%"
            innerRadius={48}
            outerRadius={88}
            paddingAngle={2}
            label={({ name, percent }) => `${name} ${((percent || 0) * 100).toFixed(0)}%`}
          >
            {propostasPorStatus.map((_, i) => (
              <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
            ))}
          </Pie>
          <Tooltip contentStyle={TOOLTIP_STYLE} />
          <Legend />
        </PieChart>
      </ChartCard>

      <ChartCard
        title="Ordens de fabricação por status"
        empty={ofEmpty}
        emptyText="Nenhuma OF. Aprove uma proposta em Gestão."
      >
        <BarChart
          data={ofsPorStatus}
          layout="vertical"
          margin={{ top: 8, right: 16, left: 8, bottom: 0 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
          <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12 }} />
          <YAxis type="category" dataKey="name" width={88} tick={{ fontSize: 12 }} />
          <Tooltip contentStyle={TOOLTIP_STYLE} />
          <Bar dataKey="value" name="OFs" fill={BRAND.red} radius={[0, 6, 6, 0]} />
        </BarChart>
      </ChartCard>
    </Row>
  );
}
