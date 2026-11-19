"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button, Checkbox, Col, Form, Input, Row, Select, Typography } from "antd";
import { PlusOutlined } from "@ant-design/icons";
import {
  ModuleFrame,
  DataTable,
  StatusPill,
  KpiStrip,
  QuickLinks,
  type Column,
} from "@/components/ModuleFrame";
import { CrudDialog, DeleteButton, ListToolbar, RowActions } from "@/components/patterns/CrudDialog";
import { useFeedback } from "@/lib/feedback";

const { Text } = Typography;

const ABAS = [
  "Dashboard",
  "Orçamentos",
  "Produção",
  "Vendas",
  "Financeiro",
  "RH",
  "Compras",
  "Estoque",
  "Expedição",
  "Pintura",
  "Configurações",
  "Cadastros",
  "Usuários",
];

type UserRow = {
  id: string;
  name: string;
  email: string;
  perfil: string;
};

type NovoUsuario = {
  name: string;
  email: string;
  password: string;
  perfil: string;
  abas: string[];
};

export function UsuariosClient({
  users,
  criar,
  excluir,
}: {
  users: UserRow[];
  criar: (formData: FormData) => Promise<{ ok: boolean; error?: string }>;
  excluir: (id: string) => Promise<{ ok: boolean; error?: string }>;
}) {
  const router = useRouter();
  const feedback = useFeedback();
  const [form] = Form.useForm<NovoUsuario>();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [pending, start] = useTransition();
  const [pendingDel, startDel] = useTransition();

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.perfil.toLowerCase().includes(q)
    );
  }, [users, search]);

  function onFinish(values: NovoUsuario) {
    const fd = new FormData();
    fd.set("name", values.name);
    fd.set("email", values.email);
    fd.set("password", values.password || "");
    fd.set("perfil", values.perfil || "Vendedor");
    (values.abas || []).forEach((a) => fd.set(`aba_${a}`, "on"));
    start(async () => {
      const res = await criar(fd);
      if (!res.ok) {
        feedback.error(res.error || "Erro ao criar");
        return;
      }
      feedback.success("Usuário criado");
      setOpen(false);
      form.resetFields();
      router.refresh();
    });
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

  const columns: Column<UserRow>[] = [
    {
      title: "Nome",
      dataIndex: "name",
      sorter: (a, b) => a.name.localeCompare(b.name),
      render: (v: string) => <Text strong>{v}</Text>,
    },
    { title: "E-mail", dataIndex: "email" },
    {
      title: "Perfil",
      dataIndex: "perfil",
      width: 150,
      render: (v: string) => <StatusPill tone="accent">{v}</StatusPill>,
    },
    {
      title: "Ações",
      key: "acoes",
      align: "right",
      width: 160,
      render: (_, u) => (
        <RowActions>
          {users.length > 1 ? (
            <DeleteButton onConfirm={() => remover(u.id)} title="Excluir usuário?" loading={pendingDel} />
          ) : (
            <Text type="secondary" style={{ fontSize: 12 }}>
              Último usuário
            </Text>
          )}
        </RowActions>
      ),
    },
  ];

  return (
    <ModuleFrame
      title="Usuários"
      subtitle="Contas de acesso e perfis de abas."
      actions={
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setOpen(true)}>
          Novo usuário
        </Button>
      }
    >
      <QuickLinks
        links={[
          { href: "/configuracoes", label: "Configurações" },
          { href: "/rh", label: "RH" },
        ]}
      />
      <KpiStrip
        items={[
          { label: "Total", value: users.length },
          { label: "Perfis", value: new Set(users.map((u) => u.perfil)).size },
        ]}
      />
      <ListToolbar search={search} onSearchChange={setSearch} searchPlaceholder="Buscar usuário…" />

      <DataTable<UserRow>
        rows={filtered}
        columns={columns}
        empty={users.length === 0 ? "Nenhum usuário. Clique em Novo usuário." : "Nenhum resultado."}
      />

      <CrudDialog
        open={open}
        onOpenChange={setOpen}
        title="Novo usuário"
        description="Defina perfil e abas liberadas no menu."
        wide
      >
        <Form<NovoUsuario>
          form={form}
          layout="vertical"
          onFinish={onFinish}
          initialValues={{ perfil: "Vendedor", abas: ABAS }}
        >
          <Row gutter={16}>
            <Col xs={24} md={12}>
              <Form.Item name="name" label="Nome" rules={[{ required: true }]}>
                <Input placeholder="Nome completo" />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item name="email" label="E-mail" rules={[{ required: true }, { type: "email" }]}>
                <Input placeholder="usuario@oficina.com" />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item
                name="password"
                label="Senha inicial"
                rules={[{ required: true, min: 8, message: "Mínimo de 8 caracteres." }]}
              >
                <Input.Password autoComplete="new-password" placeholder="Defina uma senha" />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item name="perfil" label="Perfil">
                <Select
                  options={["Admin", "Produção", "Financeiro", "Vendedor"].map((p) => ({
                    value: p,
                    label: p,
                  }))}
                />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item
            name="abas"
            label="Abas liberadas"
            rules={[{ required: true, type: "array", min: 1, message: "Selecione ao menos uma aba." }]}
          >
            <Checkbox.Group options={ABAS.map((a) => ({ label: a, value: a }))} />
          </Form.Item>

          <Button type="primary" htmlType="submit" loading={pending}>
            Cadastrar usuário
          </Button>
        </Form>
      </CrudDialog>
    </ModuleFrame>
  );
}
