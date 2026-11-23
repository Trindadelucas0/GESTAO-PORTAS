"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Button, Popconfirm, Space, Typography } from "antd";
import { CopyOutlined, DeleteOutlined, FilePdfOutlined, FileTextOutlined } from "@ant-design/icons";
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
  const router = useRouter();
  const [pending, start] = useTransition();

  function duplicar(id: string) {
    start(async () => {
      const resposta = await fetch(`/api/propostas/${id}/duplicar`, { method: "POST" });
      const dados = await resposta.json().catch(() => ({}));
      if (!resposta.ok) {
        feedback.error(dados.error || "Não foi possível duplicar");
        return;
      }
      feedback.success(`Cópia #${dados.numero} criada`);
      router.push(`/propostas/${dados.id}/documento`);
      router.refresh();
    });
  }

  function onExcluir(id: string) {
    const fd = new FormData();
    fd.set("id", id);
    start(async () => {
      const resultado = (await excluir(fd)) as { ok?: boolean; error?: string } | void;
      if (resultado && resultado.ok === false) {
        feedback.error(resultado.error || "Não foi possível excluir");
        return;
      }
      feedback.success("Proposta e registros relacionados excluídos");
      router.refresh();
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
      width: 320,
      render: (_, p) => (
        <Space size={4} wrap>
          <Link href={`/propostas/${p.id}/apuracao`}>
            <Button size="small">Abrir</Button>
          </Link>
          <Link href={`/propostas/${p.id}/documento`}>
            <Button size="small" icon={<FileTextOutlined />}>
              Proposta
            </Button>
          </Link>
          <Button size="small" type="link" icon={<CopyOutlined />} onClick={() => duplicar(p.id)}>
            Duplicar
          </Button>
          <Button size="small" type="link" icon={<FilePdfOutlined />} href={`/api/propostas/${p.id}/pdf`}>
            PDF
          </Button>
          <Popconfirm
            title="Excluir proposta e registros relacionados?"
            description="Também serão removidos a OF, a venda e o título a receber sem baixa. Esta ação não pode ser desfeita."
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
