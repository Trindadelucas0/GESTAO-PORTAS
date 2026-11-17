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
import { FornecedorForm } from "@/components/cadastros/FornecedorForm";
import type { PessoaFormFields } from "@/components/cadastros/CadastroPessoaForm";

const { Text } = Typography;

export type PessoaRow = {
  id: string;
  nome: string;
  telefone: string;
  email: string;
  cidade: string;
  dados: { cpfCnpj?: string; cnae?: string } | null;
};

export function PessoaCadastroClient({
  title,
  subtitle,
  entityLabel,
  list,
  quickLinks,
  criar,
  atualizar,
  excluir,
}: {
  title: string;
  subtitle: string;
  entityLabel: string;
  list: PessoaRow[];
  quickLinks: { href: string; label: string }[];
  criar: (formData: FormData) => Promise<{ ok: boolean; error?: string }>;
  atualizar: (id: string, formData: FormData) => Promise<{ ok: boolean; error?: string }>;
  excluir: (id: string) => Promise<{ ok: boolean; error?: string }>;
}) {
  const router = useRouter();
  const feedback = useFeedback();
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<PessoaRow | null>(null);
  const [pendingDel, startDel] = useTransition();

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return list;
    return list.filter((f) => {
      const doc = f.dados?.cpfCnpj || "";
      return (
        f.nome.toLowerCase().includes(q) ||
        f.telefone.toLowerCase().includes(q) ||
        f.cidade.toLowerCase().includes(q) ||
        doc.toLowerCase().includes(q)
      );
    });
  }, [list, search]);

  function openNew() {
    setEditing(null);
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
      feedback.success("Excluído");
      router.refresh();
    });
  }

  const defaults: Partial<PessoaFormFields> | undefined = editing
    ? {
        nome: editing.nome,
        telefone: editing.telefone,
        email: editing.email,
        cidade: editing.cidade,
        cpfCnpj: editing.dados?.cpfCnpj || "",
        cnae: editing.dados?.cnae || "",
      }
    : undefined;

  const columns: Column<PessoaRow>[] = [
    {
      title: "Nome",
      dataIndex: "nome",
      sorter: (a, b) => a.nome.localeCompare(b.nome),
      render: (nome: string) => <Text strong>{nome}</Text>,
    },
    {
      title: "Documento",
      key: "documento",
      render: (_, f) => <Text type="secondary">{f.dados?.cpfCnpj || "—"}</Text>,
    },
    {
      title: "Contato",
      key: "contato",
      render: (_, f) => (
        <span>
          {f.telefone || "—"}
          {f.email ? <Text type="secondary"> · {f.email}</Text> : null}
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
      render: (_, f) => (
        <RowActions>
          <EditButton
            onClick={() => {
              setEditing(f);
              setOpen(true);
            }}
          />
          <DeleteButton
            onConfirm={() => remover(f.id)}
            title={`Excluir ${entityLabel}?`}
            loading={pendingDel}
          />
        </RowActions>
      ),
    },
  ];

  return (
    <ModuleFrame
      title={title}
      subtitle={subtitle}
      actions={
        <Button type="primary" icon={<PlusOutlined />} onClick={openNew}>
          Novo {entityLabel}
        </Button>
      }
    >
      <QuickLinks links={quickLinks} />
      <KpiStrip
        items={[
          { label: "Total", value: list.length },
          { label: "Com documento", value: list.filter((f) => Boolean(f.dados?.cpfCnpj)).length },
          { label: "Com telefone", value: list.filter((f) => Boolean(f.telefone)).length },
        ]}
      />
      <ListToolbar
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder={`Buscar ${entityLabel}…`}
      />

      <DataTable<PessoaRow>
        rows={filtered}
        columns={columns}
        empty={
          list.length === 0
            ? `Nenhum ${entityLabel} cadastrado. Clique em Novo ${entityLabel}.`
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
        title={editing ? `Editar ${entityLabel}` : `Novo ${entityLabel}`}
        description="CNPJ preenche nome, telefone, cidade e CNAE automaticamente."
        wide
      >
        <FornecedorForm
          key={editing?.id || "new"}
          defaultValues={defaults}
          submitLabel={editing ? "Salvar alterações" : `Salvar ${entityLabel}`}
          action={async (fd) => {
            const res = editing ? await atualizar(editing.id, fd) : await criar(fd);
            if (!res.ok) {
              feedback.error(res.error || "Não foi possível salvar");
              return res;
            }
            feedback.success(editing ? "Atualizado" : "Cadastrado");
            return res;
          }}
          onSuccess={closeModal}
        />
      </CrudDialog>
    </ModuleFrame>
  );
}
