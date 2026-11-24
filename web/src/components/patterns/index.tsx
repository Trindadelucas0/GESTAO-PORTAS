"use client";

import Link from "next/link";
import {
  Affix,
  Button,
  Card,
  Col,
  Empty,
  Flex,
  Row,
  Space,
  Statistic,
  Tag,
  Typography,
} from "antd";

const { Title, Text } = Typography;

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}) {
  return (
    <Flex wrap align="flex-start" justify="space-between" gap={12} style={{ marginBottom: 20 }}>
      <div style={{ minWidth: 0 }}>
        <Title level={3} style={{ margin: 0, fontSize: 24 }}>
          {title}
        </Title>
        {subtitle ? (
          <Text type="secondary" style={{ display: "block", marginTop: 2 }}>
            {subtitle}
          </Text>
        ) : null}
      </div>
      {actions ? <Space wrap>{actions}</Space> : null}
    </Flex>
  );
}

export function EmptyState({
  title,
  description,
  actionHref,
  actionLabel,
}: {
  title: string;
  description?: string;
  actionHref?: string;
  actionLabel?: string;
}) {
  return (
    <Card>
      <Empty
        image={Empty.PRESENTED_IMAGE_SIMPLE}
        description={
          <span>
            <Text strong style={{ display: "block" }}>
              {title}
            </Text>
            {description ? <Text type="secondary">{description}</Text> : null}
          </span>
        }
      >
        {actionHref && actionLabel ? (
          <Link href={actionHref}>
            <Button type="primary">{actionLabel}</Button>
          </Link>
        ) : null}
      </Empty>
    </Card>
  );
}

export type StatusTone = "ok" | "warn" | "danger" | "accent" | "default";

export function statusTone(raw: string): StatusTone {
  const s = (raw || "").toLowerCase().replaceAll("_", " ");
  if (
    ["pago", "recebido", "aprovada", "aprovado", "entregue", "ativa", "ok", "fechada", "conclu"].some((k) =>
      s.includes(k)
    )
  )
    return "ok";
  if (["atrasado", "vencido", "cancel", "recus", "expirad", "inativ"].some((k) => s.includes(k))) return "danger";
  if (["pendente", "aguardando", "aberta", "aberto", "pronta", "rascunho", "enviado"].some((k) => s.includes(k)))
    return "warn";
  if (["fabricacao", "producao", "em "].some((k) => s.includes(k))) return "accent";
  return "default";
}

const TONE_COLOR: Record<StatusTone, string | undefined> = {
  ok: "green",
  warn: "orange",
  danger: "red",
  accent: "blue",
  default: undefined,
};

export function StatusBadge({ status, tone }: { status: string; tone?: StatusTone }) {
  const label = (status || "—").replaceAll("_", " ");
  return (
    <Tag
      color={TONE_COLOR[tone ?? statusTone(status)]}
      style={{ marginInlineEnd: 0, textTransform: "capitalize" }}
    >
      {label}
    </Tag>
  );
}

export function FormSection({
  title,
  children,
  extra,
  style,
}: {
  title?: string;
  children: React.ReactNode;
  extra?: React.ReactNode;
  style?: React.CSSProperties;
}) {
  return (
    <Card title={title} extra={extra} style={{ marginBottom: 16, ...style }}>
      {children}
    </Card>
  );
}

export function PageSplit({
  main,
  side,
  sideFirstOnMobile = false,
}: {
  main: React.ReactNode;
  side: React.ReactNode;
  sideFirstOnMobile?: boolean;
}) {
  return (
    <Row gutter={[16, 16]} align="top">
      <Col xs={{ span: 24, order: sideFirstOnMobile ? 2 : 1 }} lg={{ span: 16, order: 1 }}>
        {main}
      </Col>
      <Col xs={{ span: 24, order: sideFirstOnMobile ? 1 : 2 }} lg={{ span: 8, order: 2 }}>
        <div style={{ position: "sticky", top: 80 }}>{side}</div>
      </Col>
    </Row>
  );
}

export function MoneySummary({
  title = "Resumo",
  rows,
  total,
}: {
  title?: string;
  rows: { label: string; value: string }[];
  total?: { label: string; value: string };
}) {
  return (
    <Card title={title} size="small">
      <Space orientation="vertical" size={8} style={{ width: "100%" }}>
        {rows.map((r) => (
          <Flex key={r.label} justify="space-between" gap={12}>
            <Text type="secondary">{r.label}</Text>
            <Text strong className="tabular">
              {r.value}
            </Text>
          </Flex>
        ))}
      </Space>
      {total ? (
        <Flex
          justify="space-between"
          gap={12}
          style={{ marginTop: 12, paddingTop: 12, borderTop: "1px solid var(--border)" }}
        >
          <Text strong>{total.label}</Text>
          <Text strong className="tabular" style={{ fontSize: 16, color: "var(--brand-red)" }}>
            {total.value}
          </Text>
        </Flex>
      ) : null}
    </Card>
  );
}

export function ActionBar({ children }: { children: React.ReactNode }) {
  return (
    <Affix offsetBottom={12} className="no-print">
      <Card
        size="small"
        styles={{ body: { padding: 12 } }}
        style={{ marginTop: 20, boxShadow: "0 6px 16px rgba(0,0,0,0.12)" }}
      >
        <Space wrap>{children}</Space>
      </Card>
    </Affix>
  );
}

export function KpiStrip({
  items,
}: {
  items: { label: string; value: string | number; href?: string; hint?: string; tone?: StatusTone }[];
}) {
  return (
    <Row gutter={[12, 12]} style={{ marginBottom: 20 }}>
      {items.map((k) => {
        const card = (
          <Card
            size="small"
            hoverable={!!k.href}
            styles={{ body: { padding: "12px 16px" } }}
            style={{ height: "100%" }}
          >
            <Statistic
              title={k.label}
              value={k.value}
              styles={{
                content: {
                  fontSize: "clamp(18px, 2vw, 22px)",
                  fontWeight: 700,
                  lineHeight: 1.2,
                  overflowWrap: "anywhere",
                  color:
                    k.tone === "danger" ? "var(--danger)" : k.tone === "ok" ? "var(--ok)" : undefined,
                },
              }}
            />
            {k.hint ? (
              <Text type="secondary" style={{ fontSize: 12 }}>
                {k.hint}
              </Text>
            ) : null}
          </Card>
        );
        return (
          <Col key={k.label} flex="1 1 190px" style={{ minWidth: 0 }}>
            {k.href ? <Link href={k.href}>{card}</Link> : card}
          </Col>
        );
      })}
    </Row>
  );
}

export function Field({
  label,
  children,
  error,
  htmlFor,
  hint,
}: {
  label: string;
  children: React.ReactNode;
  error?: string;
  htmlFor?: string;
  hint?: string;
}) {
  return (
    <div style={{ marginBottom: 16 }}>
      <label htmlFor={htmlFor} style={{ display: "block", marginBottom: 4, fontSize: 13 }}>
        {label}
      </label>
      {children}
      {hint && !error ? (
        <div style={{ marginTop: 4, fontSize: 12, color: "var(--text-muted)" }}>{hint}</div>
      ) : null}
      {error ? <div style={{ marginTop: 4, fontSize: 12, color: "var(--danger)" }}>{error}</div> : null}
    </div>
  );
}
