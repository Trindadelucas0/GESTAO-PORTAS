"use client";

import { Table } from "antd";
import type { TableProps } from "antd";

export type Column<T> = NonNullable<TableProps<T>["columns"]>[number];

/**
 * Tabela padrão do sistema: densidade alta, rolagem horizontal no mobile
 * e paginação só quando a lista cresce.
 */
export function DataTable<T extends object>({
  rows,
  columns,
  rowKey = "id",
  loading,
  empty = "Nenhum registro.",
  pageSize = 20,
  size = "middle",
  scrollX = 720,
  footer,
  expandable,
  rowClassName,
  onRow,
  summary,
}: {
  rows: T[];
  columns: TableProps<T>["columns"];
  rowKey?: TableProps<T>["rowKey"];
  loading?: boolean;
  empty?: React.ReactNode;
  pageSize?: number;
  size?: TableProps<T>["size"];
  scrollX?: number | "max-content";
  footer?: TableProps<T>["footer"];
  expandable?: TableProps<T>["expandable"];
  rowClassName?: TableProps<T>["rowClassName"];
  onRow?: TableProps<T>["onRow"];
  summary?: TableProps<T>["summary"];
}) {
  return (
    <Table<T>
      dataSource={rows}
      columns={columns}
      rowKey={rowKey}
      loading={loading}
      size={size}
      scroll={{ x: scrollX }}
      footer={footer}
      expandable={expandable}
      rowClassName={rowClassName}
      onRow={onRow}
      summary={summary}
      locale={{ emptyText: empty }}
      pagination={
        rows.length > pageSize
          ? { pageSize, showSizeChanger: false, size: "small" }
          : false
      }
    />
  );
}
