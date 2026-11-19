"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button, Col, Form, Input, InputNumber, Row, Select, Typography } from "antd";
import { PlusOutlined } from "@ant-design/icons";
import { ModuleFrame, DataTable, QuickLinks, KpiStrip, type Column } from "@/components/ModuleFrame";
import {
  CrudDialog,
  DeleteButton,
  EditButton,
  ListToolbar,
  RowActions,
} from "@/components/patterns/CrudDialog";
import { useFeedback } from "@/lib/feedback";
import { money } from "@/lib/utils";

const { Text } = Typography;

export type ServicoRow = {
  id: string;
  descricao: string;
  cnae: string;
  unidadeMO: string;
  valor: number;
};

const UNIDADES = ["Hora", "Unidade", "Diária", "Metro", "Metro quadrado", "Kit", "Visita"];

type ServicoFormValues = {
  descricao: string;
  cnae: string;
  unidadeMO: string;
  valor: number;
};

function ServicoForm({
  defaultValues,
  submitLabel,
  action,
  onSuccess,
}: {
  defaultValues?: Partial<ServicoRow>;
  submitLabel: string;
  action: (formData: FormData) => Promise<{ ok: boolean; error?: string }>;
  onSuccess: () => void;
}) {
  const feedback = useFeedback();
  const [pending, start] = useTransition();

  function onFinish(values: ServicoFormValues) {
    const fd = new FormData();
    fd.set("descricao", values.descricao ?? "");
    fd.set("cnae", values.cnae ?? "");
    fd.set("unidadeMO", values.unidadeMO ?? "Hora");
    fd.set("valor", String(values.valor ?? 0));
    start(async () => {
      const res = await action(fd);
      if (!res.ok) {
        feedback.error(res.error || "Erro ao salvar");
        return;
      }
      feedback.success("Salvo");
      onSuccess();
    });
  }

  return (
    <Form<ServicoFormValues>
      layout="vertical"
      onFinish={onFinish}
      initialValues={{
        descricao: defaultValues?.descricao || "",
        cnae: defaultValues?.cnae || "",
        unidadeMO: defaultValues?.unidadeMO || "Hora",
        valor: defaultValues?.valor ?? 0,
      }}
    >
      <Row gutter={16}>
        <Col xs={24} md={12}>
          <Form.Item name="descricao" label="Descrição" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
        </Col>
        <Col xs={24} md={12}>
          <Form.Item name="cnae" label="CNAE">
            <Input />
          </Form.Item>
        </Col>
        <Col xs={24} md={12}>
          <Form.Item name="unidadeMO" label="Unidade M.O.">
            <Select options={UNIDADES.map((u) => ({ value: u, label: u }))} />
          </Form.Item>
        </Col>
        <Col xs={24} md={12}>
          <Form.Item name="valor" label="Valor (R$)">
            <InputNumber min={0} step={0.01} decimalSeparator="," style={{ width: "100%" }} />
          </Form.Item>
        </Col>
      </Row>
      <Button type="primary" htmlType="submit" loading={pending}>
        {submitLabel}
      </Button>
    </Form>
  );
}

export function ServicosClient({
  list,
  criar,
  atualizar,
  excluir,
}: {
  list: ServicoRow[];
  criar: (formData: FormData) => Promise<{ ok: boolean; error?: string }>;
  atualizar: (id: string, formData: FormData) => Promise<{ ok: boolean; error?: string }>;
  excluir: (id: string) => Promise<{ ok: boolean; error?: string }>;
}) {
  const router = useRouter();
  const feedback = useFeedback();
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<ServicoRow | null>(null);
  const [pendingDel, startDel] = useTransition();

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return list;
    return list.filter((s) => s.descricao.toLowerCase().includes(q) || s.cnae.toLowerCase().includes(q));
  }, [list, search]);

  function closeModal() {
    setOpen(false);
    setEditing(null);
    router.refresh();
  }

  function remover(id: string) {
    startDel(async () => {
      const res = await excluir(id);
      if (!res.ok) {
        feedback.error(res.error || "Erro ao excluir");
        return;
      }
      feedback.success("Excluído");
      router.refresh();
    });
  }

  const columns: Column<ServicoRow>[] = [
    {
      title: "Descrição",
      dataIndex: "descricao",
      sorter: (a, b) => a.descricao.localeCompare(b.descricao),
      render: (v: string) => <Text strong>{v}</Text>,
    },
    { title: "CNAE", dataIndex: "cnae", render: (v: string) => v || "—" },
    { title: "Unidade", dataIndex: "unidadeMO", width: 140 },
    {
      title: "Valor",
      dataIndex: "valor",
      align: "right",
      width: 140,
      sorter: (a, b) => a.valor - b.valor,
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
      width: 180,
      render: (_, s) => (
        <RowActions>
          <EditButton
            onClick={() => {
              setEditing(s);
              setOpen(true);
            }}
          />
          <DeleteButton onConfirm={() => remover(s.id)} title="Excluir serviço?" loading={pendingDel} />
        </RowActions>
      ),
    },
  ];

  return (
    <ModuleFrame
      title="Serviços"
      subtitle="Mão de obra e serviços com CNAE e valor."
      actions={
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={() => {
            setEditing(null);
            setOpen(true);
          }}
        >
          Novo serviço
        </Button>
      }
    >
      <QuickLinks
        links={[
          { href: "/cadastros/produtos", label: "Produtos" },
          { href: "/propostas/nova", label: "Nova proposta" },
        ]}
      />
      <KpiStrip
        items={[
          { label: "Total", value: list.length },
          {
            label: "Valor médio",
            value:
              list.length === 0 ? money(0) : money(list.reduce((s, x) => s + x.valor, 0) / list.length),
          },
        ]}
      />
      <ListToolbar search={search} onSearchChange={setSearch} searchPlaceholder="Buscar serviço…" />

      <DataTable<ServicoRow>
        rows={filtered}
        columns={columns}
        empty={list.length === 0 ? "Nenhum serviço. Clique em Novo serviço." : "Nenhum resultado."}
      />

      <CrudDialog
        open={open}
        onOpenChange={(v) => {
          if (!v) {
            setOpen(false);
            setEditing(null);
          } else setOpen(true);
        }}
        title={editing ? "Editar serviço" : "Novo serviço"}
        wide
      >
        <ServicoForm
          key={editing?.id || "new"}
          submitLabel={editing ? "Salvar alterações" : "Cadastrar"}
          defaultValues={editing || undefined}
          action={async (fd) => (editing ? atualizar(editing.id, fd) : criar(fd))}
          onSuccess={closeModal}
        />
      </CrudDialog>
    </ModuleFrame>
  );
}
