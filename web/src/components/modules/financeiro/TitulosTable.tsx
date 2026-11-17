"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Button, InputNumber, Popconfirm, Popover, Select, Space, Typography } from "antd";
import { CheckOutlined, DeleteOutlined } from "@ant-design/icons";
import { DataTable, StatusPill, type Column } from "@/components/ModuleFrame";
import { useFeedback } from "@/lib/feedback";
import { money } from "@/lib/utils";

const { Text } = Typography;

export type TituloRow = {
  id: string;
  descricao: string;
  pessoaNome: string;
  categoriaNome: string | null;
  vencimentoLabel: string;
  formaPagamento: string;
  valor: number;
  aberto: number;
  statusLabel: string;
  tone: "ok" | "warn" | "danger";
  pago: boolean;
  pagoEmLabel: string | null;
  /** Só em "a pagar": parcela, documento e grupo de parcelas. */
  parcelaLabel?: string;
  documentoTipo?: string | null;
  documentoRef?: string | null;
  grupoId?: string | null;
  grupoInfo?: string | null;
};

type Conta = { id: string; nome: string };

function BaixaForm({
  row,
  contasCaixa,
  acaoLabel,
  onBaixar,
  pending,
}: {
  row: TituloRow;
  contasCaixa: Conta[];
  acaoLabel: string;
  onBaixar: (id: string, valor: number, contaCaixaId: string) => void;
  pending: boolean;
}) {
  const [valor, setValor] = useState<number>(row.aberto);
  const [contaCaixaId, setContaCaixaId] = useState<string>(contasCaixa[0]?.id || "");

  return (
    <Space orientation="vertical" size={8} style={{ width: 240 }}>
      <div>
        <Text type="secondary" style={{ fontSize: 12 }}>
          Valor da baixa
        </Text>
        <InputNumber
          min={0.01}
          max={row.aberto}
          step={0.01}
          decimalSeparator=","
          value={valor}
          onChange={(v) => setValor(Number(v ?? 0))}
          style={{ width: "100%" }}
        />
      </div>
      <div>
        <Text type="secondary" style={{ fontSize: 12 }}>
          Conta
        </Text>
        <Select
          value={contaCaixaId}
          onChange={setContaCaixaId}
          style={{ width: "100%" }}
          options={contasCaixa.map((c) => ({ value: c.id, label: c.nome }))}
        />
      </div>
      <Button
        type="primary"
        block
        loading={pending}
        disabled={valor <= 0}
        onClick={() => onBaixar(row.id, valor, contaCaixaId)}
      >
        {acaoLabel}
      </Button>
    </Space>
  );
}

export function TitulosTable({
  tipo,
  rows,
  contasCaixa,
  baixar,
  excluir,
  empty,
}: {
  tipo: "receber" | "pagar";
  rows: TituloRow[];
  contasCaixa: Conta[];
  baixar: (formData: FormData) => Promise<unknown>;
  excluir: (formData: FormData) => Promise<unknown>;
  empty?: React.ReactNode;
}) {
  const feedback = useFeedback();
  const [pending, start] = useTransition();
  const [openId, setOpenId] = useState<string | null>(null);
  const acaoLabel = tipo === "receber" ? "Receber" : "Pagar";

  function onBaixar(id: string, valor: number, contaCaixaId: string) {
    const fd = new FormData();
    fd.set("id", id);
    fd.set("valor", String(valor));
    fd.set("contaCaixaId", contaCaixaId);
    start(async () => {
      await baixar(fd);
      feedback.success(tipo === "receber" ? "Título recebido" : "Título pago");
      setOpenId(null);
    });
  }

  function onExcluir(id: string) {
    const fd = new FormData();
    fd.set("id", id);
    start(async () => {
      await excluir(fd);
      feedback.success("Título excluído");
    });
  }

  const isPagar = tipo === "pagar";

  const columns: Column<TituloRow>[] = [
    {
      title: "Título",
      key: "titulo",
      render: (_, c) => (
        <div>
          <Text strong style={{ display: "block" }}>
            {c.descricao}
          </Text>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {c.pessoaNome}
            {c.categoriaNome ? ` · ${c.categoriaNome}` : ""}
            {c.grupoInfo ? ` · ${c.grupoInfo}` : ""}
          </Text>
          {c.grupoId ? (
            <Link href={`/financeiro/pagar?grupo=${c.grupoId}`} style={{ display: "block" }}>
              <Text style={{ fontSize: 12, color: "var(--brand-red)" }}>Ver grupo de parcelas</Text>
            </Link>
          ) : null}
        </div>
      ),
    },
    {
      title: "Vencimento",
      dataIndex: "vencimentoLabel",
      width: 130,
      render: (v: string) => <span className="tabular">{v}</span>,
    },
    ...(isPagar
      ? ([
          {
            title: "Parc.",
            dataIndex: "parcelaLabel",
            align: "center",
            width: 90,
            render: (v?: string) => <span className="tabular">{v || "—"}</span>,
          },
          {
            title: "Doc",
            key: "doc",
            width: 140,
            render: (_: unknown, c: TituloRow) => (
              <div style={{ textTransform: "capitalize" }}>
                {c.documentoTipo || "—"}
                {c.documentoRef ? (
                  <Text type="secondary" style={{ display: "block", fontSize: 11 }}>
                    {c.documentoRef}
                  </Text>
                ) : null}
              </div>
            ),
          },
        ] as Column<TituloRow>[])
      : ([
          {
            title: "Forma",
            dataIndex: "formaPagamento",
            width: 110,
            render: (v: string) => <Text type="secondary">{v}</Text>,
          },
        ] as Column<TituloRow>[])),
    {
      title: "Valor",
      dataIndex: "valor",
      align: "right",
      width: 150,
      sorter: (a, b) => a.valor - b.valor,
      render: (_, c) => (
        <div>
          <Text strong className="tabular">
            {money(c.valor)}
          </Text>
          {!c.pago && c.aberto !== c.valor ? (
            <Text type="secondary" style={{ display: "block", fontSize: 11 }}>
              aberto {money(c.aberto)}
            </Text>
          ) : null}
        </div>
      ),
    },
    {
      title: "Status",
      key: "status",
      width: 140,
      render: (_, c) => (
        <div>
          <StatusPill tone={c.tone}>{c.statusLabel}</StatusPill>
          {c.pagoEmLabel ? (
            <Text type="secondary" style={{ display: "block", fontSize: 11, marginTop: 2 }}>
              em {c.pagoEmLabel}
            </Text>
          ) : null}
        </div>
      ),
    },
    {
      title: "Ações",
      key: "acoes",
      align: "right",
      width: 190,
      render: (_, c) => (
        <Space size={4}>
          {!c.pago ? (
            <Popover
              trigger="click"
              open={openId === c.id}
              onOpenChange={(v) => setOpenId(v ? c.id : null)}
              title={acaoLabel}
              content={
                <BaixaForm
                  row={c}
                  contasCaixa={contasCaixa}
                  acaoLabel={acaoLabel}
                  onBaixar={onBaixar}
                  pending={pending}
                />
              }
            >
              <Button type="link" size="small" icon={<CheckOutlined />}>
                {acaoLabel}
              </Button>
            </Popover>
          ) : null}
          <Popconfirm
            title="Excluir título?"
            description="Esta ação não pode ser desfeita."
            okText="Excluir"
            cancelText="Cancelar"
            okButtonProps={{ danger: true }}
            onConfirm={() => onExcluir(c.id)}
          >
            <Button type="link" size="small" danger icon={<DeleteOutlined />}>
              Excluir
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return <DataTable<TituloRow> rows={rows} columns={columns} scrollX={960} empty={empty} />;
}
