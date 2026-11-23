"use client";

import { useId } from "react";
import { useRouter } from "next/navigation";
import { Button, Flex, Input, Typography } from "antd";

const { Text } = Typography;

function todayLocalKey() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(
    2,
    "0"
  )}`;
}

export function FinanceiroDateControl({
  label,
  pathname,
  value,
  params,
}: {
  label: string;
  pathname: string;
  value: string;
  params?: Record<string, string>;
}) {
  const id = useId();
  const router = useRouter();

  function navigate(date: string) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return;
    const query = new URLSearchParams(params);
    query.set("data", date);
    router.push(`${pathname}?${query.toString()}`);
  }

  return (
    <Flex wrap align="flex-end" gap={8}>
      <label htmlFor={id} style={{ display: "grid", gap: 4 }}>
        <Text type="secondary" style={{ fontSize: 12 }}>
          {label}
        </Text>
        <Input
          id={id}
          type="date"
          value={value}
          onChange={(event) => navigate(event.target.value)}
          style={{ width: 168, minHeight: 44, fontSize: 16 }}
        />
      </label>
      <Button style={{ minHeight: 44 }} onClick={() => navigate(todayLocalKey())}>
        Hoje
      </Button>
    </Flex>
  );
}
