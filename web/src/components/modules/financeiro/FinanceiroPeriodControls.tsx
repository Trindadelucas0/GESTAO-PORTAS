"use client";

import { useRouter } from "next/navigation";
import { Button, DatePicker, Flex, Segmented, Space, Typography } from "antd";
import { LeftOutlined, RightOutlined } from "@ant-design/icons";
import dayjs, { type Dayjs } from "dayjs";

const { Text } = Typography;

function clampDayToMonth(month: Dayjs, day: number) {
  return month.date(Math.min(day, month.daysInMonth()));
}

export function FluxoPeriodControl({
  periodo,
  data,
  intervalo,
}: {
  periodo: "dia" | "semana" | "mes";
  data: string;
  intervalo: string;
}) {
  const router = useRouter();
  const selected = dayjs(data);
  const label = periodo === "dia" ? "Dia escolhido" : periodo === "semana" ? "Semana que contém" : "Mês analisado";

  function navigate(nextPeriod: string, nextDate: Dayjs) {
    router.push(`/financeiro/fluxo?periodo=${nextPeriod}&data=${nextDate.format("YYYY-MM-DD")}`);
  }

  function shift(amount: number) {
    const unit = periodo === "dia" ? "day" : periodo === "semana" ? "week" : "month";
    navigate(periodo, selected.add(amount, unit));
  }

  return (
    <Flex wrap align="flex-end" gap={12} style={{ marginBottom: 20 }}>
      <label style={{ display: "grid", gap: 4 }}>
        <Text type="secondary" style={{ fontSize: 12 }}>Visualizar por</Text>
        <Segmented
          value={periodo}
          options={[{ label: "Dia", value: "dia" }, { label: "Semana", value: "semana" }, { label: "Mês", value: "mes" }]}
          onChange={(value) => navigate(String(value), selected)}
        />
      </label>
      <label style={{ display: "grid", gap: 4 }}>
        <Text type="secondary" style={{ fontSize: 12 }}>{label}</Text>
        <DatePicker
          value={selected}
          picker={periodo === "mes" ? "month" : "date"}
          format={periodo === "mes" ? "MMMM [de] YYYY" : "DD/MM/YYYY"}
          allowClear={false}
          onChange={(value) => value && navigate(periodo, value)}
          style={{ minWidth: 190, minHeight: 40 }}
        />
      </label>
      <Space.Compact>
        <Button aria-label="Período anterior" icon={<LeftOutlined />} onClick={() => shift(-1)}>Anterior</Button>
        <Button onClick={() => navigate(periodo, dayjs())}>Hoje</Button>
        <Button onClick={() => shift(1)}>Próximo</Button>
      </Space.Compact>
      <Text type="secondary" style={{ paddingBottom: 9 }}>{intervalo}</Text>
    </Flex>
  );
}

export function RelatorioPeriodControl({ mes, ate }: { mes: string; ate: string }) {
  const router = useRouter();
  const selectedMonth = dayjs(`${mes}-01`);
  const selectedCutoff = dayjs(ate);

  function navigate(nextMonth: Dayjs, nextCutoff: Dayjs) {
    router.push(`/financeiro/relatorios?mes=${nextMonth.format("YYYY-MM")}&ate=${nextCutoff.format("YYYY-MM-DD")}`);
  }

  function changeMonth(nextMonth: Dayjs) {
    navigate(nextMonth, clampDayToMonth(nextMonth, selectedCutoff.date()));
  }

  function shift(amount: number) {
    changeMonth(selectedMonth.add(amount, "month"));
  }

  return (
    <Flex wrap align="flex-end" gap={12} style={{ marginBottom: 20 }}>
      <label style={{ display: "grid", gap: 4 }}>
        <Text type="secondary" style={{ fontSize: 12 }}>Mês analisado</Text>
        <DatePicker
          picker="month"
          value={selectedMonth}
          format="MMMM [de] YYYY"
          allowClear={false}
          onChange={(value) => value && changeMonth(value)}
          style={{ minWidth: 190, minHeight: 40 }}
        />
      </label>
      <label style={{ display: "grid", gap: 4 }}>
        <Text type="secondary" style={{ fontSize: 12 }}>Acumulado até</Text>
        <DatePicker
          value={selectedCutoff}
          format="DD/MM/YYYY"
          allowClear={false}
          onChange={(value) => value && navigate(dayjs(value).startOf("month"), value)}
          style={{ minWidth: 160, minHeight: 40 }}
        />
      </label>
      <Space.Compact>
        <Button aria-label="Mês anterior" icon={<LeftOutlined />} onClick={() => shift(-1)}>Anterior</Button>
        <Button onClick={() => navigate(dayjs().startOf("month"), dayjs())}>Hoje</Button>
        <Button icon={<RightOutlined />} iconPlacement="end" onClick={() => shift(1)}>Próximo</Button>
      </Space.Compact>
    </Flex>
  );
}
