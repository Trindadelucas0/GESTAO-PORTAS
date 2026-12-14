"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Flex, Input, Select } from "antd";
import { SearchOutlined } from "@ant-design/icons";

export type FilterSelect = {
  name: string;
  value: string;
  width?: number;
  options: { value: string; label: string }[];
};

/**
 * Barra de filtros que navega por querystring.
 * O Select do antd não é um campo nativo, então a navegação é feita aqui
 * em vez de um <form method="get">.
 */
export function FilterForm({
  basePath,
  searchName = "q",
  searchValue = "",
  searchPlaceholder = "Buscar…",
  selects = [],
  submitLabel = "Filtrar",
  preservedParams = {},
}: {
  basePath: string;
  searchName?: string;
  searchValue?: string;
  searchPlaceholder?: string;
  selects?: FilterSelect[];
  submitLabel?: string;
  preservedParams?: Record<string, string>;
}) {
  const router = useRouter();
  const [search, setSearch] = useState(searchValue);
  const [values, setValues] = useState<Record<string, string>>(
    Object.fromEntries(selects.map((s) => [s.name, s.value]))
  );

  function apply() {
    const params = new URLSearchParams();
    if (search.trim()) params.set(searchName, search.trim());
    for (const [k, v] of Object.entries(values)) {
      if (v) params.set(k, v);
    }
    for (const [k, v] of Object.entries(preservedParams)) {
      if (v) params.set(k, v);
    }
    const qs = params.toString();
    router.push(qs ? `${basePath}?${qs}` : basePath);
  }

  return (
    <Flex wrap gap={8} style={{ marginBottom: 16 }}>
      <Input
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        onPressEnter={apply}
        placeholder={searchPlaceholder}
        prefix={<SearchOutlined />}
        allowClear
        style={{ flex: 1, minWidth: 200, maxWidth: 320 }}
      />
      {selects.map((s) => (
        <Select
          key={s.name}
          value={values[s.name] ?? ""}
          onChange={(v) => setValues((prev) => ({ ...prev, [s.name]: v }))}
          style={{ minWidth: s.width ?? 170 }}
          options={s.options}
        />
      ))}
      <Button type="primary" onClick={apply}>
        {submitLabel}
      </Button>
    </Flex>
  );
}
