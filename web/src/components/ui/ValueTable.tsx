"use client";

import { Typography } from "antd";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { money } from "@/lib/utils";

const { Text } = Typography;

export type ValueColumn = {
  title: string;
  key: string;
  align?: "left" | "right" | "center";
  /** money formata em R$; text mantém como veio. */
  format?: "money" | "text";
  tone?: "ok" | "danger" | "default";
  strong?: boolean;
  width?: number;
};

export type ValueRow = Record<string, string | number | null> & { key: string };

/**
 * Tabela declarativa para páginas server: colunas e linhas são dados puros,
 * sem funções de render atravessando a fronteira server → client.
 */
export function ValueTable({
  columns,
  rows,
  empty = "Sem dados.",
  scrollX = 520,
}: {
  columns: ValueColumn[];
  rows: ValueRow[];
  empty?: React.ReactNode;
  scrollX?: number;
}) {
  const cols: Column<ValueRow>[] = columns.map((c) => ({
    title: c.title,
    dataIndex: c.key,
    align: c.align,
    width: c.width,
    render: (value: string | number | null) => {
      const content = value == null ? "—" : c.format === "money" ? money(Number(value) || 0) : String(value);
      return (
        <Text
          strong={c.strong}
          type={c.tone === "ok" ? "success" : c.tone === "danger" ? "danger" : undefined}
          className={c.format === "money" ? "tabular" : undefined}
        >
          {content}
        </Text>
      );
    },
  }));

  return (
    <DataTable<ValueRow>
      rows={rows}
      columns={cols}
      rowKey="key"
      size="small"
      scrollX={scrollX}
      empty={empty}
    />
  );
}
