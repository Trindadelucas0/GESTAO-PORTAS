"use client";

import { Card, Col, Empty, Row } from "antd";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { BRAND } from "@/theme/tokens";
import { money } from "@/lib/utils";
import type { MetaDashboardItem, MetaEvolutionPoint, MetaStatus } from "@/models/services/metasDashboard";

const TOOLTIP_STYLE = {
  borderRadius: 8,
  border: "1px solid var(--border)",
  fontSize: 13,
} as const;

const STATUS_COLORS: Record<MetaStatus, string> = {
  atingida: BRAND.ok,
  em_andamento: BRAND.warn,
  agendada: BRAND.silver,
  encerrada: BRAND.red,
};

function ChartEmpty({ text }: { text: string }) {
  return <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={text} style={{ paddingTop: 64 }} />;
}

export function MetasOverviewCharts({
  metas,
  situacoes,
}: {
  metas: MetaDashboardItem[];
  situacoes: { name: string; value: number; status: MetaStatus }[];
}) {
  const activeSituations = situacoes.filter((item) => item.value > 0);
  const chartHeight = Math.max(280, metas.length * 48);

  return (
    <Row gutter={[16, 16]} style={{ marginBottom: 20 }}>
      <Col xs={24} lg={9}>
        <Card title="Situação das metas" style={{ height: "100%" }} styles={{ body: { height: 320 } }}>
          {activeSituations.length === 0 ? (
            <ChartEmpty text="Cadastre uma meta para acompanhar as situações." />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={activeSituations}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="46%"
                  innerRadius={52}
                  outerRadius={86}
                  paddingAngle={3}
                  label={({ value }) => String(value)}
                >
                  {activeSituations.map((entry) => (
                    <Cell key={entry.status} fill={STATUS_COLORS[entry.status]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(value) => [Number(value), "Metas"]} />
                <Legend verticalAlign="bottom" />
              </PieChart>
            </ResponsiveContainer>
          )}
        </Card>
      </Col>
      <Col xs={24} lg={15}>
        <Card
          title="Meta × realizado"
          extra="Todas as metas cadastradas"
          style={{ height: "100%" }}
          styles={{ body: { height: 320, overflowY: metas.length > 6 ? "auto" : "hidden" } }}
        >
          {metas.length === 0 ? (
            <ChartEmpty text="Ainda não existem metas para comparar." />
          ) : (
            <div style={{ height: chartHeight, minHeight: "100%" }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={metas} layout="vertical" margin={{ top: 4, right: 16, left: 8, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" horizontal={false} />
                  <XAxis
                    type="number"
                    tick={{ fontSize: 12 }}
                    tickFormatter={(value) => `${Math.round(Number(value) / 1000)}k`}
                  />
                  <YAxis
                    type="category"
                    dataKey="titulo"
                    width={112}
                    tick={{ fontSize: 12 }}
                    tickFormatter={(value) => String(value).length > 16 ? `${String(value).slice(0, 15)}…` : String(value)}
                  />
                  <Tooltip formatter={(value) => money(Number(value) || 0)} contentStyle={TOOLTIP_STYLE} />
                  <Legend />
                  <Bar dataKey="valorMeta" name="Meta" fill={BRAND.red} radius={[0, 5, 5, 0]} />
                  <Bar dataKey="realizado" name="Realizado" fill={BRAND.graphite} radius={[0, 5, 5, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>
      </Col>
    </Row>
  );
}

export function MetaEvolutionChart({ data, loading }: { data: MetaEvolutionPoint[]; loading?: boolean }) {
  return (
    <Card title="Evolução acumulada" extra="Realizado × ritmo esperado" loading={loading}>
      <div style={{ height: 320 }}>
        {data.length === 0 ? (
          <ChartEmpty text="Não há período disponível para montar a evolução." />
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 12, right: 16, left: 0, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="label" tick={{ fontSize: 12 }} minTickGap={24} />
              <YAxis
                tick={{ fontSize: 12 }}
                width={58}
                tickFormatter={(value) => `${Math.round(Number(value) / 1000)}k`}
              />
              <Tooltip formatter={(value) => money(Number(value) || 0)} contentStyle={TOOLTIP_STYLE} />
              <Legend />
              <Line
                type="monotone"
                dataKey="esperado"
                name="Ritmo esperado"
                stroke={BRAND.red}
                strokeDasharray="6 5"
                strokeWidth={2}
                dot={false}
              />
              <Line
                type="monotone"
                dataKey="realizado"
                name="Realizado"
                stroke={BRAND.graphite}
                strokeWidth={3}
                connectNulls={false}
                dot={{ r: 3 }}
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>
    </Card>
  );
}
