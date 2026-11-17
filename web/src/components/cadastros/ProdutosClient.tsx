"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button, Col, Input, Row, Typography } from "antd";
import { PlusOutlined } from "@ant-design/icons";
import { Field } from "@/components/patterns";
import { ModuleFrame, DataTable, QuickLinks, KpiStrip, type Column } from "@/components/ModuleFrame";
import {
  CrudDialog,
  DeleteButton,
  EditButton,
  ListToolbar,
  RowActions,
} from "@/components/patterns/CrudDialog";
import { useFeedback } from "@/lib/feedback";

const { Text } = Typography;

export type ProdutoRow = {
  id: string;
  nome: string;
  unidade: string;
  sku: string;
  categoria: string;
  dados: { estoqueMinimo?: number; ncm?: string } | null;
};

function ProdutoForm({
  defaultValues,
  submitLabel,
  action,
  onSuccess,
}: {
  defaultValues?: Partial<{
    nome: string;
    unidade: string;
    sku: string;
    categoria: string;
    estoqueMinimo: string;
    ncm: string;
  }>;
  submitLabel: string;
  action: (formData: FormData) => Promise<{ ok: boolean; error?: string }>;
  onSuccess: () => void;
}) {
  const feedback = useFeedback();
  const [pending, start] = useTransition();
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        start(async () => {
          const res = await action(fd);
          if (!res.ok) {
            feedback.error(res.error || "Erro ao salvar");
            return;
          }
          feedback.success("Salvo");
          onSuccess();
        });
      }}
    >
      <Row gutter={16}>
        <Col xs={24} md={12}>
          <Field label="Nome">
            <Input name="nome" required defaultValue={defaultValues?.nome || ""} />
          </Field>
        </Col>
        <Col xs={12} md={6}>
          <Field label="Unidade">
            <Input name="unidade" defaultValue={defaultValues?.unidade || "un"} />
          </Field>
        </Col>
        <Col xs={12} md={6}>
          <Field label="SKU">
            <Input name="sku" defaultValue={defaultValues?.sku || ""} />
          </Field>
        </Col>
        <Col xs={24} md={12}>
          <Field label="Categoria">
            <Input name="categoria" defaultValue={defaultValues?.categoria || ""} />
          </Field>
        </Col>
        <Col xs={12} md={6}>
          <Field label="Estoque mínimo">
            <Input name="estoqueMinimo" type="number" defaultValue={defaultValues?.estoqueMinimo || "0"} />
          </Field>
        </Col>
        <Col xs={12} md={6}>
          <Field label="NCM">
            <Input name="ncm" defaultValue={defaultValues?.ncm || ""} />
          </Field>
        </Col>
      </Row>
      <Button type="primary" htmlType="submit" loading={pending}>
        {submitLabel}
      </Button>
    </form>
  );
}

export function ProdutosClient({
  list,
  criar,
  atualizar,
  excluir,
}: {
  list: ProdutoRow[];
  criar: (formData: FormData) => Promise<{ ok: boolean; error?: string }>;
  atualizar: (id: string, formData: FormData) => Promise<{ ok: boolean; error?: string }>;
  excluir: (id: string) => Promise<{ ok: boolean; error?: string }>;
}) {
  const router = useRouter();
  const feedback = useFeedback();
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<ProdutoRow | null>(null);
  const [pendingDel, startDel] = useTransition();

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (p) =>
        p.nome.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.categoria.toLowerCase().includes(q)
    );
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

  const columns: Column<ProdutoRow>[] = [
    {
      title: "Produto",
      dataIndex: "nome",
      sorter: (a, b) => a.nome.localeCompare(b.nome),
      render: (nome: string) => <Text strong>{nome}</Text>,
    },
    { title: "SKU", dataIndex: "sku", render: (v: string) => v || "—" },
    { title: "Unidade", dataIndex: "unidade", width: 110 },
    { title: "Categoria", dataIndex: "categoria", render: (v: string) => v || "—" },
    {
      title: "Ações",
      key: "acoes",
      align: "right",
      width: 180,
      render: (_, p) => (
        <RowActions>
          <EditButton
            onClick={() => {
              setEditing(p);
              setOpen(true);
            }}
          />
          <DeleteButton onConfirm={() => remover(p.id)} title="Excluir produto?" loading={pendingDel} />
        </RowActions>
      ),
    },
  ];

  return (
    <ModuleFrame
      title="Produtos"
      subtitle="Itens de catálogo para estoque e compras."
      actions={
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={() => {
            setEditing(null);
            setOpen(true);
          }}
        >
          Novo produto
        </Button>
      }
    >
      <QuickLinks
        links={[
          { href: "/estoque", label: "Estoque" },
          { href: "/compras", label: "Compras" },
        ]}
      />
      <KpiStrip
        items={[
          { label: "Total", value: list.length },
          { label: "Com SKU", value: list.filter((p) => Boolean(p.sku)).length },
          { label: "Categorias", value: new Set(list.map((p) => p.categoria).filter(Boolean)).size },
        ]}
      />
      <ListToolbar search={search} onSearchChange={setSearch} searchPlaceholder="Buscar produto, SKU…" />

      <DataTable<ProdutoRow>
        rows={filtered}
        columns={columns}
        empty={list.length === 0 ? "Nenhum produto. Clique em Novo produto." : "Nenhum resultado."}
      />

      <CrudDialog
        open={open}
        onOpenChange={(v) => {
          if (!v) {
            setOpen(false);
            setEditing(null);
          } else setOpen(true);
        }}
        title={editing ? "Editar produto" : "Novo produto"}
        wide
      >
        <ProdutoForm
          key={editing?.id || "new"}
          submitLabel={editing ? "Salvar alterações" : "Cadastrar"}
          defaultValues={
            editing
              ? {
                  nome: editing.nome,
                  unidade: editing.unidade,
                  sku: editing.sku,
                  categoria: editing.categoria,
                  estoqueMinimo: String(editing.dados?.estoqueMinimo ?? 0),
                  ncm: editing.dados?.ncm || "",
                }
              : undefined
          }
          action={async (fd) => (editing ? atualizar(editing.id, fd) : criar(fd))}
          onSuccess={closeModal}
        />
      </CrudDialog>
    </ModuleFrame>
  );
}
