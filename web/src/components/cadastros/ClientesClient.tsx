"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button, Typography } from "antd";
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
import { ClienteForm, type ClienteFormFields } from "@/components/cadastros/ClienteForm";

const { Text } = Typography;

export type ClienteRow = {
  id: string;
  nome: string;
  telefone: string;
  email: string;
  cidade: string;
  obs: string;
  dados: ClienteFormFields | Record<string, string>;
};

export function ClientesClient({
  list,
  criar,
  atualizar,
  excluir,
}: {
  list: ClienteRow[];
  criar: (formData: FormData) => Promise<{ ok: boolean; error?: string }>;
  atualizar: (id: string, formData: FormData) => Promise<{ ok: boolean; error?: string }>;
  excluir: (id: string) => Promise<{ ok: boolean; error?: string }>;
}) {
  const router = useRouter();
  const feedback = useFeedback();
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<ClienteRow | null>(null);
  const [pendingDel, startDel] = useTransition();

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (c) =>
        c.nome.toLowerCase().includes(q) ||
        c.telefone.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.cidade.toLowerCase().includes(q)
    );
  }, [list, search]);

  function openNew() {
    setEditing(null);
    setOpen(true);
  }

  function openEdit(row: ClienteRow) {
    setEditing(row);
    setOpen(true);
  }

  function closeModal() {
    setOpen(false);
    setEditing(null);
    router.refresh();
  }

  function remover(id: string) {
    startDel(async () => {
      const res = await excluir(id);
      if (!res.ok) {
        feedback.error(res.error || "Não foi possível excluir");
        return;
      }
      feedback.success("Cliente excluído");
      router.refresh();
    });
  }

  const defaults: Partial<ClienteFormFields> | undefined = editing
    ? {
        nome: editing.nome,
        telefone: editing.telefone,
        email: editing.email,
        cidade: editing.cidade,
        obs: editing.obs,
        cpfCnpj: String((editing.dados as ClienteFormFields)?.cpfCnpj || ""),
        endereco: String((editing.dados as ClienteFormFields)?.endereco || ""),
        bairro: String((editing.dados as ClienteFormFields)?.bairro || ""),
        uf: String((editing.dados as ClienteFormFields)?.uf || ""),
        cep: String((editing.dados as ClienteFormFields)?.cep || ""),
        cnae: String((editing.dados as ClienteFormFields)?.cnae || ""),
      }
    : undefined;

  const columns: Column<ClienteRow>[] = [
    {
      title: "Cliente",
      dataIndex: "nome",
      sorter: (a, b) => a.nome.localeCompare(b.nome),
      render: (nome: string) => <Text strong>{nome}</Text>,
    },
    {
      title: "Contato",
      key: "contato",
      render: (_, c) => (
        <span>
          {c.telefone || "—"}
          {c.email ? <Text type="secondary"> · {c.email}</Text> : null}
        </span>
      ),
    },
    {
      title: "Cidade",
      dataIndex: "cidade",
      render: (cidade: string) => cidade || "—",
    },
    {
      title: "Ações",
      key: "acoes",
      align: "right",
      width: 180,
      render: (_, c) => (
        <RowActions>
          <EditButton onClick={() => openEdit(c)} />
          <DeleteButton
            onConfirm={() => remover(c.id)}
            title="Excluir cliente?"
            description="O cliente será removido do cadastro."
            loading={pendingDel}
          />
        </RowActions>
      ),
    },
  ];

  return (
    <ModuleFrame
      title="Clientes"
      subtitle="Master data usado nas propostas."
      actions={
        <Button type="primary" icon={<PlusOutlined />} onClick={openNew}>
          Novo cliente
        </Button>
      }
    >
      <QuickLinks
        links={[
          { href: "/cadastros/fornecedores", label: "Fornecedores" },
          { href: "/cadastros/produtos", label: "Produtos" },
          { href: "/cadastros/servicos", label: "Serviços" },
          { href: "/cadastros/transportadoras", label: "Transportadoras" },
          { href: "/propostas/nova", label: "Nova proposta" },
        ]}
      />

      <KpiStrip
        items={[
          { label: "Total", value: list.length },
          { label: "Com telefone", value: list.filter((c) => Boolean(c.telefone)).length },
          { label: "Com e-mail", value: list.filter((c) => Boolean(c.email)).length },
        ]}
      />

      <ListToolbar
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Buscar cliente, telefone, cidade…"
      />

      <DataTable<ClienteRow>
        rows={filtered}
        columns={columns}
        empty={
          list.length === 0
            ? "Nenhum cliente cadastrado. Clique em Novo cliente."
            : "Nenhum resultado para a busca."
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
        title={editing ? "Editar cliente" : "Novo cliente"}
        description="CNPJ/CEP preenchem automaticamente quando disponíveis."
        wide
      >
        <ClienteForm
          key={editing?.id || "new"}
          defaultValues={defaults}
          submitLabel={editing ? "Salvar alterações" : "Salvar cliente"}
          action={async (fd) => {
            const res = editing ? await atualizar(editing.id, fd) : await criar(fd);
            if (!res.ok) {
              feedback.error(res.error || "Não foi possível salvar");
              return res;
            }
            feedback.success(editing ? "Cliente atualizado" : "Cliente cadastrado");
            return res;
          }}
          onSuccess={closeModal}
        />
      </CrudDialog>
    </ModuleFrame>
  );
}
