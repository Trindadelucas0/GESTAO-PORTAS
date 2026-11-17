"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button, Col, Form, Input, InputNumber, Row, Space, Typography } from "antd";
import { DownloadOutlined, PlusOutlined } from "@ant-design/icons";
import {
  ModuleFrame,
  StatusPill,
  DataTable,
  KpiStrip,
  QuickLinks,
  type Column,
} from "@/components/ModuleFrame";
import {
  CrudDialog,
  DeleteButton,
  EditButton,
  ListToolbar,
  RowActions,
} from "@/components/patterns/CrudDialog";
import { useFeedback } from "@/lib/feedback";

const { Text } = Typography;

export type EstoqueRow = {
  id: string;
  nome: string;
  sku: string;
  unidade: string;
  quantidade: number;
  minimo: number;
};

type ItemForm = {
  nome: string;
  sku?: string;
  unidade: string;
  quantidade: number;
  minimo: number;
};

function AjusteInline({
  id,
  pending,
  onAjustar,
}: {
  id: string;
  pending: boolean;
  onAjustar: (id: string, delta: number) => void;
}) {
  const [delta, setDelta] = useState<number>(1);
  return (
    <Space.Compact>
      <InputNumber
        size="small"
        value={delta}
        onChange={(v) => setDelta(Number(v ?? 0))}
        style={{ width: 72 }}
        aria-label="Ajuste de quantidade"
      />
      <Button size="small" disabled={pending} onClick={() => onAjustar(id, delta)}>
        +/−
      </Button>
    </Space.Compact>
  );
}

export function EstoqueClient({
  itens,
  baixos,
  salvar,
  ajustar,
  excluir,
}: {
  itens: EstoqueRow[];
  baixos: number;
  salvar: (formData: FormData) => Promise<{ ok: boolean; error?: string }>;
  ajustar: (formData: FormData) => Promise<{ ok: boolean }>;
  excluir: (id: string) => Promise<{ ok: boolean }>;
}) {
  const router = useRouter();
  const feedback = useFeedback();
  const [form] = Form.useForm<ItemForm>();
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<EstoqueRow | null>(null);
  const [pending, start] = useTransition();
  const [pendingDel, startDel] = useTransition();

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return itens;
    return itens.filter((i) => i.nome.toLowerCase().includes(q) || i.sku.toLowerCase().includes(q));
  }, [itens, search]);

  function closeModal() {
    setOpen(false);
    setEditing(null);
    router.refresh();
  }

  function openForm(row: EstoqueRow | null) {
    setEditing(row);
    form.setFieldsValue({
      nome: row?.nome || "",
      sku: row?.sku || "",
      unidade: row?.unidade || "un",
      quantidade: row?.quantidade ?? 0,
      minimo: row?.minimo ?? 0,
    });
    setOpen(true);
  }

  function onFinish(values: ItemForm) {
    const fd = new FormData();
    if (editing) fd.set("id", editing.id);
    fd.set("nome", values.nome);
    fd.set("sku", values.sku || "");
    fd.set("unidade", values.unidade || "un");
    fd.set("quantidade", String(values.quantidade ?? 0));
    fd.set("minimo", String(values.minimo ?? 0));
    start(async () => {
      const res = await salvar(fd);
      if (!res.ok) {
        feedback.error(res.error || "Erro ao salvar");
        return;
      }
      feedback.success(editing ? "Item atualizado" : "Item cadastrado");
      closeModal();
    });
  }

  function onAjustar(id: string, delta: number) {
    const fd = new FormData();
    fd.set("id", id);
    fd.set("delta", String(delta));
    start(async () => {
      await ajustar(fd);
      feedback.success("Estoque ajustado");
      router.refresh();
    });
  }

  function remover(id: string) {
    startDel(async () => {
      await excluir(id);
      feedback.success("Excluído");
      router.refresh();
    });
  }

  const columns: Column<EstoqueRow>[] = [
    {
      title: "Item",
      key: "item",
      render: (_, i) => (
        <div>
          <Text strong style={{ display: "block" }}>
            {i.nome}
          </Text>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {i.sku || "sem SKU"} · {i.unidade}
          </Text>
        </div>
      ),
    },
    {
      title: "Qtd",
      dataIndex: "quantidade",
      align: "right",
      width: 90,
      sorter: (a, b) => a.quantidade - b.quantidade,
      render: (v: number) => (
        <Text strong className="tabular">
          {v}
        </Text>
      ),
    },
    {
      title: "Mín.",
      dataIndex: "minimo",
      align: "right",
      width: 90,
      render: (v: number) => <span className="tabular">{v}</span>,
    },
    {
      title: "Status",
      key: "status",
      width: 110,
      render: (_, i) => (
        <StatusPill tone={i.quantidade <= i.minimo ? "danger" : "ok"}>
          {i.quantidade <= i.minimo ? "baixo" : "ok"}
        </StatusPill>
      ),
    },
    {
      title: "Ajuste",
      key: "ajuste",
      width: 160,
      render: (_, i) => <AjusteInline id={i.id} pending={pending} onAjustar={onAjustar} />,
    },
    {
      title: "Ações",
      key: "acoes",
      align: "right",
      width: 180,
      render: (_, i) => (
        <RowActions>
          <EditButton onClick={() => openForm(i)} />
          <DeleteButton
            onConfirm={() => remover(i.id)}
            title="Excluir item do estoque?"
            loading={pendingDel}
          />
        </RowActions>
      ),
    },
  ];

  return (
    <ModuleFrame
      title="Estoque"
      subtitle={`${itens.length} itens · ${baixos} abaixo do mínimo.`}
      actions={
        <>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => openForm(null)}>
            Novo item
          </Button>
          <Button icon={<DownloadOutlined />} href="/api/export?kind=estoque">
            Exportar Excel
          </Button>
        </>
      }
    >
      <QuickLinks
        links={[
          { href: "/compras", label: "Compras" },
          { href: "/producao", label: "Produção" },
          { href: "/configuracoes/materiais", label: "Materiais" },
        ]}
      />

      <KpiStrip
        items={[
          { label: "Itens", value: itens.length },
          {
            label: "Abaixo do mínimo",
            value: baixos,
            hint: baixos > 0 ? "Reposição" : undefined,
            tone: baixos > 0 ? "danger" : undefined,
          },
          { label: "Em dia", value: itens.length - baixos, tone: "ok" },
        ]}
      />

      <ListToolbar search={search} onSearchChange={setSearch} searchPlaceholder="Buscar item ou SKU…" />

      <DataTable<EstoqueRow>
        rows={filtered}
        columns={columns}
        scrollX={900}
        empty={
          itens.length === 0 ? (
            <span>
              Estoque vazio. Clique em Novo item ou <Link href="/compras">registre uma compra</Link>.
            </span>
          ) : (
            "Nenhum resultado."
          )
        }
      />

      <CrudDialog
        open={open}
        onOpenChange={(v) => {
          if (!v) {
            setOpen(false);
            setEditing(null);
          } else setOpen(true);
        }}
        title={editing ? "Editar item" : "Novo item"}
        wide
      >
        <Form<ItemForm> form={form} layout="vertical" onFinish={onFinish}>
          <Row gutter={16}>
            <Col xs={24} md={12}>
              <Form.Item name="nome" label="Nome" rules={[{ required: true }]}>
                <Input placeholder="Guia lateral 7cm" />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item name="sku" label="SKU">
                <Input placeholder="SKU-001" />
              </Form.Item>
            </Col>
            <Col xs={8}>
              <Form.Item name="unidade" label="Unidade">
                <Input />
              </Form.Item>
            </Col>
            <Col xs={8}>
              <Form.Item name="quantidade" label="Quantidade">
                <InputNumber min={0} step={0.01} decimalSeparator="," style={{ width: "100%" }} />
              </Form.Item>
            </Col>
            <Col xs={8}>
              <Form.Item name="minimo" label="Mínimo">
                <InputNumber min={0} step={0.01} decimalSeparator="," style={{ width: "100%" }} />
              </Form.Item>
            </Col>
          </Row>
          <Button type="primary" htmlType="submit" loading={pending}>
            {editing ? "Salvar alterações" : "Salvar item"}
          </Button>
        </Form>
      </CrudDialog>
    </ModuleFrame>
  );
}
