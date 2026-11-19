"use client";

import { Space } from "antd";
import { PageHeader } from "@/components/patterns";
import { ActionBar } from "@/components/ModuleFrame";
import { TopStages, type WizardStage } from "@/components/TopStages";

export function WizardShell({
  propostaId,
  current,
  title,
  subtitle,
  actions,
  children,
  wide,
}: {
  propostaId: string;
  current: WizardStage;
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
  /** Apuração/ficha usam layout mais largo */
  wide?: boolean;
}) {
  return (
    <div className="page-enter" style={{ maxWidth: wide ? 1120 : 880, margin: "0 auto" }}>
      <TopStages propostaId={propostaId} current={current} />
      <PageHeader title={title} subtitle={subtitle} actions={actions} />
      <Space orientation="vertical" size={16} style={{ width: "100%" }}>
        {children}
      </Space>
    </div>
  );
}

export function WizardActions({ children }: { children: React.ReactNode }) {
  return <ActionBar>{children}</ActionBar>;
}
