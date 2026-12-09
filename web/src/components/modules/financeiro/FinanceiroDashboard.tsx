"use client";

import Link from "next/link";
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card, Col, Empty, Flex, Row, Select, Space, Tag, Typography } from "antd";
import { BRAND } from "@/theme/tokens";
import { money } from "@/lib/utils";
import { tipoPlanoContaLabel } from "@/lib/planoContas";

const { Text, Title } = Typography;

export type PlanoContaOption = {
  id: string;
  nome: string;
  tipo: string;
  descricaoUso: string;
};

const NAV_ITEMS = [
  { key: "relatorios", href: "/financeiro/relatorios", label: "Relatórios" },
  { key: "fluxo", href: "/financeiro/fluxo", label: "Fluxo de caixa" },
  { key: "receber", href: "/financeiro/receber", label: "A receber" },
  { key: "recibos", href: "/financeiro/recibos", label: "Recibos" },
  { key: "pagar", href: "/financeiro/pagar", label: "A pagar" },
  { key: "contas", href: "/financeiro/contas", label: "Contas e plano de contas" },
];

export function FinanceiroNav({ active }: { active: string }) {
  return (
    <nav aria-label="Navegação do Financeiro" style={{ marginBottom: 20, overflowX: "auto" }}>
      <Flex gap={6} style={{ minWidth: "max-content", paddingBottom: 2 }}>
        {NAV_ITEMS.map((item) => {
          const selected = item.key === active;
          return (
            <Link
              key={item.key}
              href={item.href}
              aria-current={selected ? "page" : undefined}
              style={{
                display: "inline-flex",
                alignItems: "center",
                minHeight: 40,
                padding: "0 14px",
                borderRadius: 6,
                border: `1px solid ${selected ? BRAND.red : "var(--border)"}`,
                background: selected ? BRAND.redSoft : "#fff",
                color: selected ? BRAND.redDark : "var(--text)",
                fontWeight: selected ? 700 : 500,
                whiteSpace: "nowrap",
              }}
            >
              {item.label}
            </Link>
          );
        })}
      </Flex>
    </nav>
  );
}

export function FinanceHero({
  eyebrow,
  value,
  description,
  tags = [],
}: {
  eyebrow: string;
  value: string;
  description: string;
  tags?: { label: string; tone?: "ok" | "warn" | "danger" }[];
}) {
  return (
    <Card
      style={{ marginBottom: 20, borderTop: `3px solid ${BRAND.red}`, boxShadow: "0 2px 8px rgba(0,0,0,0.05)" }}
      styles={{ body: { padding: 20 } }}
    >
      <Flex wrap align="flex-end" justify="space-between" gap={16}>
        <div style={{ minWidth: 0 }}>
          <Text type="secondary" style={{ fontSize: 12, textTransform: "uppercase", letterSpacing: "0.05em" }}>
            {eyebrow}
          </Text>
          <Title level={2} className="tabular" style={{ margin: "4px 0", color: BRAND.graphite, fontSize: 30 }}>
            {value}
          </Title>
          <Text type="secondary" style={{ display: "block", maxWidth: 720 }}>
            {description}
          </Text>
        </div>
        {tags.length ? (
          <Space wrap>
            {tags.map((tag) => (
              <Tag
                key={tag.label}
                color={tag.tone === "danger" ? "red" : tag.tone === "warn" ? "orange" : tag.tone === "ok" ? "green" : undefined}
                style={{ padding: "4px 10px", margin: 0 }}
              >
                {tag.label}
              </Tag>
            ))}
          </Space>
        ) : null}
      </Flex>
    </Card>
  );
}

const TOOLTIP_STYLE = { borderRadius: 8, border: "1px solid var(--border)", fontSize: 13 } as const;

export function PlanoContasChart({
  title,
  data,
  tone,
  emptyText,
}: {
  title: string;
  data: { nome: string; valor: number }[];
  tone: "entrada" | "saida";
  emptyText: string;
}) {
  const sorted = [...data].sort((a, b) => b.valor - a.valor).slice(0, 8);
  return (
    <Card title={title} style={{ height: "100%" }} styles={{ body: { height: 310 } }}>
      {sorted.length === 0 ? (
        <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={emptyText} style={{ paddingTop: 70 }} />
      ) : (
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={sorted} layout="vertical" margin={{ top: 4, right: 16, left: 16, bottom: 4 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" horizontal={false} />
            <XAxis type="number" tick={{ fontSize: 11 }} tickFormatter={(v) => `${Math.round(Number(v) / 1000)}k`} />
            <YAxis type="category" dataKey="nome" width={132} tick={{ fontSize: 11 }} />
            <Tooltip formatter={(value) => money(Number(value) || 0)} contentStyle={TOOLTIP_STYLE} />
            <Bar dataKey="valor" name="Total" fill={tone === "entrada" ? BRAND.ok : BRAND.red} radius={[0, 5, 5, 0]} />
          </BarChart>
        </ResponsiveContainer>
      )}
    </Card>
  );
}

export function FluxoEvolutionChart({
  data,
}: {
  data: { data: string; realizado: number; previsto: number }[];
}) {
  return (
    <Card title="Evolução do saldo" style={{ marginBottom: 16 }} styles={{ body: { height: 320 } }}>
      {data.length === 0 ? (
        <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Sem movimentos ou títulos neste período." style={{ paddingTop: 70 }} />
      ) : (
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 16, left: 0, bottom: 4 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
            <XAxis dataKey="data" tick={{ fontSize: 11 }} />
            <YAxis tick={{ fontSize: 11 }} width={62} tickFormatter={(v) => `${Math.round(Number(v) / 1000)}k`} />
            <Tooltip formatter={(value) => money(Number(value) || 0)} contentStyle={TOOLTIP_STYLE} />
            <Legend />
            <Line type="monotone" dataKey="realizado" name="Saldo realizado" stroke={BRAND.graphite} strokeWidth={2} dot={false} />
            <Line type="monotone" dataKey="previsto" name="Saldo previsto" stroke={BRAND.red} strokeWidth={2} strokeDasharray="5 4" dot={false} />
          </LineChart>
        </ResponsiveContainer>
      )}
    </Card>
  );
}

export function PlanoContaSelect({
  value,
  onChange,
  contas,
  placeholder = "Selecione o plano de contas",
  allowClear = true,
}: {
  value?: string;
  onChange?: (value?: string) => void;
  contas: PlanoContaOption[];
  placeholder?: string;
  allowClear?: boolean;
}) {
  const selected = contas.find((conta) => conta.id === value);
  return (
    <Space orientation="vertical" size={4} style={{ width: "100%" }}>
      <Select
        value={value}
        onChange={onChange}
        allowClear={allowClear}
        showSearch
        placeholder={placeholder}
        style={{ width: "100%" }}
        filterOption={(input, option) => String(option?.search || "").toLocaleLowerCase("pt-BR").includes(input.toLocaleLowerCase("pt-BR"))}
        options={contas.map((conta) => ({
          value: conta.id,
          search: `${conta.nome} ${conta.descricaoUso}`,
          label: (
            <Flex vertical gap={1} style={{ paddingBlock: 3 }}>
              <Text strong>{conta.nome}</Text>
              <Text type="secondary" style={{ fontSize: 11 }}>{tipoPlanoContaLabel(conta.tipo)}</Text>
            </Flex>
          ),
        }))}
        optionRender={(option) => {
          const conta = contas.find((item) => item.id === option.value);
          return conta ? (
            <div style={{ paddingBlock: 3 }}>
              <Text strong style={{ display: "block" }}>{conta.nome}</Text>
              <Text type="secondary" style={{ fontSize: 11 }}>{conta.descricaoUso || tipoPlanoContaLabel(conta.tipo)}</Text>
            </div>
          ) : option.label;
        }}
      />
      {selected?.descricaoUso ? <Text type="secondary" style={{ fontSize: 12 }}>{selected.descricaoUso}</Text> : null}
    </Space>
  );
}

export function FinanceChartsRow({ children }: { children: React.ReactNode }) {
  return <Row gutter={[16, 16]} style={{ marginBottom: 20 }}>{children}</Row>;
}

export function FinanceChartCol({ children }: { children: React.ReactNode }) {
  return <Col xs={24} lg={12}>{children}</Col>;
}
