"use client";

import Link from "next/link";
import { useTransition } from "react";
import { Button, Popconfirm, Space, Typography } from "antd";
import { DeleteOutlined, FilePdfOutlined } from "@ant-design/icons";
import { DataTable, StatusBadge, type Column } from "@/components/ModuleFrame";
import { useFeedback } from "@/lib/feedback";
import { money } from "@/lib/utils";

const { Text } = Typography;

export type PropostaRow = {
  id: string;
  numero: number;
  clienteNome: string;
  tipo: string;
  status: string;
  valorFinal: number;
};

const TIPO_LABEL: Record<string, string> = {
  peca_completa: "Porta",
  revendedor: "Revendedor",
  materiais: "Materiais",
  servicos: "Serviços",
};

export function PropostasTable({
  rows,
  excluir,
  empty,
}: {
  rows: PropostaRow[];
  excluir: (formData: FormData) => Promise<unknown>;
  empty?: React.ReactNode;
}) {
  const feedback = useFeedback();
  const [pending, start] = useTransition();

  function onExcluir(id: string) {
    const fd = new FormData();
    fd.set("id", id);
    start(async () => {
      await excluir(fd);
      feedback.success("Proposta excluída");
    });
  }

  const columns: Column<PropostaRow>[] = [
    {
      title: "Proposta",
      key: "proposta",
      render: (_, p) => (
        <Link href={`/propostas/${p.id}/apuracao`}>
          <Text strong>
            #{p.numero} · {p.clienteNome || "Sem cliente"}
          </Text>
        </Link>
      ),
    },
    {
      title: "Tipo",
      dataIndex: "tipo",
      width: 140,
      render: (t: string) => <Text type="secondary">{TIPO_LABEL[t] || t}</Text>,
    },
    {
      title: "Status",
      dataIndex: "status",
      width: 130,
      render: (s: string) => <StatusBadge status={s} />,
    },
    {
      title: "Valor",
      dataIndex: "valorFinal",
      align: "right",
      width: 150,
      sorter: (a, b) => a.valorFinal - b.valorFinal,
      render: (v: number) => (
        <Text strong className="tabular">
          {money(v)}
        </Text>
      ),
    },
    {
      title: "Ações",
      key: "acoes",
      align: "right",
      width: 230,
      render: (_, p) => (
        <Space size={4}>
          <Link href={`/propostas/${p.id}/apuracao`}>
            <Button size="small">Abrir</Button>
          </Link>
          <Button size="small" type="link" icon={<FilePdfOutlined />} href={`/api/propostas/${p.id}/pdf`}>
            PDF
          </Button>
          <Popconfirm
            title="Excluir proposta?"
            description="Esta ação não pode ser desfeita."
            okText="Excluir"
            cancelText="Cancelar"
            okButtonProps={{ danger: true, loading: pending }}
            onConfirm={() => onExcluir(p.id)}
          >
            <Button size="small" type="link" danger icon={<DeleteOutlined />}>
              Excluir
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return <DataTable<PropostaRow> rows={rows} columns={columns} scrollX={820} empty={empty} />;
}
