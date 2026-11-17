"use client";

import { Typography } from "antd";

const { Text } = Typography;

/**
 * Lista enxuta de duas colunas (conteúdo à esquerda, valor à direita).
 * Substitui o List do antd, que está depreciado na v6.
 */
export function SimpleList<T>({
  items,
  renderItem,
  empty = "Sem registros.",
  size = "default",
}: {
  items: T[];
  renderItem: (item: T, index: number) => React.ReactNode;
  empty?: React.ReactNode;
  size?: "small" | "default";
}) {
  if (items.length === 0) {
    return (
      <Text type="secondary" style={{ display: "block", padding: "12px 0" }}>
        {empty}
      </Text>
    );
  }

  const pad = size === "small" ? "6px 0" : "10px 0";

  return (
    <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
      {items.map((item, i) => (
        <li
          key={i}
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            padding: pad,
            borderTop: i === 0 ? "none" : "1px solid var(--border)",
          }}
        >
          {renderItem(item, i)}
        </li>
      ))}
    </ul>
  );
}
