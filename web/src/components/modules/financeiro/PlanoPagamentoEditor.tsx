"use client";

import { Button, Card, Col, DatePicker, Flex, InputNumber, Row, Select, Space, Typography } from "antd";
import { DeleteOutlined, PlusOutlined } from "@ant-design/icons";
import dayjs from "dayjs";
import { FORMAS_PAGAMENTO, type FormaPagamento } from "@/lib/financeiro";
import type { PlanoPagamentoParte } from "@/lib/planoPagamento";
import { money } from "@/lib/utils";

const { Text } = Typography;

type Props = {
  value?: PlanoPagamentoParte[];
  onChange?: (value: PlanoPagamentoParte[]) => void;
  total: number;
  formaPadrao?: FormaPagamento;
  dataPadrao?: string;
};

export function PlanoPagamentoEditor({
  value,
  onChange,
  total,
  formaPadrao = "Pix",
  dataPadrao = dayjs().format("YYYY-MM-DD"),
}: Props) {
  const partes = value?.length
    ? value
    : [
        {
          modo: "percentual" as const,
          valor: 100,
          formaPagamento: formaPadrao,
          parcelas: 1,
          primeiroVencimento: dataPadrao,
        },
      ];

  function atualizar(indice: number, patch: Partial<PlanoPagamentoParte>) {
    onChange?.(partes.map((parte, atual) => (atual === indice ? { ...parte, ...patch } : parte)));
  }

  function adicionar() {
    onChange?.([
      ...partes,
      {
        modo: "valor",
        valor: 0,
        formaPagamento: formaPadrao,
        parcelas: 1,
        primeiroVencimento: dataPadrao,
      },
    ]);
  }

  function remover(indice: number) {
    if (partes.length === 1) return;
    onChange?.(partes.filter((_, atual) => atual !== indice));
  }

  const soma = partes.reduce(
    (acumulado, parte) =>
      acumulado + (parte.modo === "percentual" ? (total * Number(parte.valor || 0)) / 100 : Number(parte.valor || 0)),
    0
  );
  const diferenca = Math.round((total - soma) * 100) / 100;

  return (
    <Space orientation="vertical" size={12} style={{ width: "100%" }}>
      {partes.map((parte, indice) => (
        <Card
          key={indice}
          size="small"
          title={indice === 0 ? "Entrada / primeira condição" : `Condição ${indice + 1}`}
          extra={
            partes.length > 1 ? (
              <Button type="text" danger icon={<DeleteOutlined />} onClick={() => remover(indice)} />
            ) : null
          }
        >
          <Row gutter={12}>
            <Col xs={12} md={5}>
              <Text type="secondary">Cálculo</Text>
              <Select
                value={parte.modo}
                onChange={(modo) => atualizar(indice, { modo })}
                style={{ width: "100%", marginTop: 4 }}
                options={[
                  { value: "percentual", label: "Percentual" },
                  { value: "valor", label: "Valor" },
                ]}
              />
            </Col>
            <Col xs={12} md={5}>
              <Text type="secondary">{parte.modo === "percentual" ? "Percentual (%)" : "Valor (R$)"}</Text>
              <InputNumber
                min={parte.modo === "percentual" ? 0.01 : 0.01}
                max={parte.modo === "percentual" ? 100 : undefined}
                step={0.01}
                value={parte.valor}
                onChange={(valor) => atualizar(indice, { valor: Number(valor || 0) })}
                style={{ width: "100%", marginTop: 4 }}
              />
            </Col>
            <Col xs={12} md={5}>
              <Text type="secondary">Forma</Text>
              <Select
                value={parte.formaPagamento}
                onChange={(formaPagamento) => atualizar(indice, { formaPagamento })}
                style={{ width: "100%", marginTop: 4 }}
                options={FORMAS_PAGAMENTO.map((forma) => ({ value: forma, label: forma }))}
              />
            </Col>
            <Col xs={12} md={3}>
              <Text type="secondary">Parcelas</Text>
              <InputNumber
                min={1}
                max={60}
                value={parte.parcelas}
                onChange={(parcelas) => atualizar(indice, { parcelas: Number(parcelas || 1) })}
                style={{ width: "100%", marginTop: 4 }}
              />
            </Col>
            <Col xs={24} md={6}>
              <Text type="secondary">Primeiro vencimento</Text>
              <DatePicker
                format="DD/MM/YYYY"
                value={dayjs(parte.primeiroVencimento)}
                onChange={(data) =>
                  atualizar(indice, { primeiroVencimento: (data || dayjs()).format("YYYY-MM-DD") })
                }
                style={{ width: "100%", marginTop: 4 }}
              />
            </Col>
          </Row>
        </Card>
      ))}
      <Flex justify="space-between" align="center" wrap gap={8}>
        <Button icon={<PlusOutlined />} onClick={adicionar}>
          Adicionar condição
        </Button>
        <Text type={Math.abs(diferenca) <= 0.01 ? "success" : "danger"}>
          Planejado {money(soma)} · diferença {money(diferenca)}
        </Text>
      </Flex>
    </Space>
  );
}
