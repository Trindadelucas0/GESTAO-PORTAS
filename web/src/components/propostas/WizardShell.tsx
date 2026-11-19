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
  full,
}: {
  propostaId: string;
  current: WizardStage;
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
  /** Apuração/ficha usam layout mais largo */
  wide?: boolean;
  /** Proposta comercial: formulário e PDF lado a lado, na largura da página. */
  full?: boolean;
}) {
  const maxWidth = full ? "100%" : wide ? 1120 : 880;
  return (
    <div className="page-enter" style={{ maxWidth, margin: "0 auto" }}>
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
