"use client";

import Link from "next/link";
import { Card, Empty, Space, Typography } from "antd";
import { PageHeader, StatusBadge, type StatusTone } from "@/components/patterns";

const { Text } = Typography;

export { PageSplit, ActionBar, KpiStrip, MoneySummary, EmptyState, StatusBadge, Field, type StatusTone } from "@/components/patterns";
export { DataTable, type Column } from "@/components/ui/DataTable";

export function ModuleFrame({
  title,
  subtitle,
  actions,
  children,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="page-enter">
      <PageHeader title={title} subtitle={subtitle} actions={actions} />
      {children}
    </div>
  );
}

export function EmptyHint({ children }: { children: React.ReactNode }) {
  return (
    <Card>
      <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={children} />
    </Card>
  );
}

export function StatusPill({ children, tone }: { children: React.ReactNode; tone?: StatusTone }) {
  return <StatusBadge status={String(children ?? "")} tone={tone} />;
}

export function QuickLinks({ links }: { links: { href: string; label: string }[] }) {
  return (
    <Space wrap size={16} style={{ marginBottom: 16 }}>
      {links.map((l) => (
        <Link key={l.href} href={l.href}>
          <Text strong style={{ color: "var(--brand-red)" }}>
            {l.label}
          </Text>
        </Link>
      ))}
    </Space>
  );
}

export function FormCard({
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
