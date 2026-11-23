"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button, Form, Input, InputNumber, Segmented, Select, Typography } from "antd";
import { PlusOutlined } from "@ant-design/icons";
import {
  ModuleFrame,
  StatusPill,
  DataTable,
  QuickLinks,
  KpiStrip,
  type Column,
} from "@/components/ModuleFrame";
import { CrudDialog, ListToolbar } from "@/components/patterns/CrudDialog";
import { useFeedback } from "@/lib/feedback";
import { money } from "@/lib/utils";
import { PlanoPagamentoEditor } from "@/components/modules/financeiro/PlanoPagamentoEditor";
import type { PlanoPagamentoParte } from "@/lib/planoPagamento";
import dayjs from "dayjs";

const { Text } = Typography;

type Venda = {
  id: string;
  numero: number;
  clienteNome: string;
  formaPagamento: string;
  valor: number;
  status: string;
  createdAt: string;
  proposta: { id: string; numero: number } | null;
};

type ClienteOpt = { id: string; nome: string };

type FilterStatus = "todas" | "ativas" | "outras";

type NovaVendaValues = {
  clienteId?: string;
  clienteNome?: string;
  valor: number;
  plano: PlanoPagamentoParte[];
};

function formatDate(iso: string) {
  try {
    return new Date(iso).toLocaleDateString("pt-BR");
  } catch {
    return "—";
  }
}

export function VendasClient({
  vendas,
  clientes,
  novaVenda,
}: {
  vendas: Venda[];
  clientes: ClienteOpt[];
  novaVenda: (formData: FormData) => Promise<{ ok: boolean; error?: string }>;
}) {
  const router = useRouter();
  const feedback = useFeedback();
  const [form] = Form.useForm<NovaVendaValues>();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<FilterStatus>("todas");
  const [clienteLivre, setClienteLivre] = useState(false);
  const [pending, start] = useTransition();
  const novoValor = Form.useWatch("valor", form) || 0;

  const ativas = vendas.filter((v) => v.status === "ativa").length;
  const comProposta = vendas.filter((v) => Boolean(v.proposta)).length;
  const valorTotal = vendas.reduce((acc, v) => acc + v.valor, 0);

  const filtered = useMemo(() => {
    let rows = vendas;
    if (filter === "ativas") rows = rows.filter((v) => v.status === "ativa");
    if (filter === "outras") rows = rows.filter((v) => v.status !== "ativa");
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(
      (v) =>
        v.clienteNome.toLowerCase().includes(q) ||
        String(v.numero).includes(q) ||
        v.formaPagamento.toLowerCase().includes(q) ||
        v.status.toLowerCase().includes(q)
    );
  }, [vendas, search, filter]);

  function onFinish(values: NovaVendaValues) {
    const nome = clienteLivre
      ? (values.clienteNome || "").trim()
      : clientes.find((c) => c.id === values.clienteId)?.nome || "";
    if (!nome) {
      feedback.error("Selecione ou informe o cliente");
      return;
    }
    const fd = new FormData();
    fd.set("clienteNome", nome);
    if (!clienteLivre && values.clienteId) fd.set("clienteId", values.clienteId);
    fd.set("valor", String(values.valor ?? 0));
    fd.set("plano", JSON.stringify(values.plano));
    start(async () => {
      const res = await novaVenda(fd);
      if (!res.ok) {
        feedback.error(res.error || "Erro ao salvar");
        return;
      }
      feedback.success("Venda registrada");
      setOpen(false);
      form.resetFields();
      router.refresh();
    });
  }

  const columns: Column<Venda>[] = [
    {
      title: "Venda",
      key: "venda",
      render: (_, v) => (
        <Text strong>
          #{v.numero} · {v.clienteNome}
        </Text>
      ),
    },
    {
      title: "Data",
      dataIndex: "createdAt",
      width: 120,
      sorter: (a, b) => a.createdAt.localeCompare(b.createdAt),
      render: (iso: string) => (
        <Text type="secondary" className="tabular">
          {formatDate(iso)}
        </Text>
      ),
    },
    {
      title: "Origem",
      key: "origem",
      width: 140,
      render: (_, v) =>
        v.proposta ? (
          <Link href={`/propostas/${v.proposta.id}/apuracao`}>
            <Text style={{ color: "var(--brand-red)" }}>Prop. #{v.proposta.numero}</Text>
          </Link>
        ) : (
          <Text type="secondary">Manual</Text>
        ),
    },
    {
      title: "Forma",
      dataIndex: "formaPagamento",
      width: 140,
      render: (v: string) => <Text type="secondary">{v}</Text>,
    },
    {
      title: "Valor",
      dataIndex: "valor",
      align: "right",
      width: 150,
      sorter: (a, b) => a.valor - b.valor,
      render: (v: number) => (
        <Text strong className="tabular">
          {money(v)}
        </Text>
      ),
    },
    {
      title: "Status",
      dataIndex: "status",
      width: 120,
      render: (s: string) => <StatusPill>{s}</StatusPill>,
    },
  ];

  return (
    <ModuleFrame
      title="Vendas"
      subtitle="Geradas por aprovação de proposta ou lançamento manual."
      actions={
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={() => {
            form.resetFields();
            setClienteLivre(false);
            setOpen(true);
          }}
        >
          Nova venda
        </Button>
      }
    >
      <QuickLinks
        links={[
          { href: "/gestao", label: "Aprovar propostas" },
          { href: "/financeiro/receber", label: "Contas a receber" },
          { href: "/cadastros/clientes", label: "Clientes" },
        ]}
      />

      <KpiStrip
        items={[
          { label: "Total vendas", value: vendas.length },
          { label: "Valor total", value: money(valorTotal) },
          { label: "Ativas", value: ativas, tone: "ok" },
          { label: "Com proposta", value: comProposta, hint: "Originadas de orçamento" },
        ]}
      />

      <ListToolbar
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Buscar nº, cliente ou forma…"
        actions={
          <Segmented<FilterStatus>
            value={filter}
            onChange={setFilter}
            options={[
              { value: "todas", label: "Todas" },
              { value: "ativas", label: "Ativas" },
              { value: "outras", label: "Outras" },
            ]}
          />
        }
      />

      <DataTable<Venda>
        rows={filtered}
        columns={columns}
        empty={
          vendas.length === 0
            ? "Nenhuma venda ainda. Aprove uma proposta ou clique em Nova venda."
            : "Nenhum resultado neste filtro."
        }
      />

      <CrudDialog
        open={open}
        onOpenChange={setOpen}
        title="Nova venda"
        description="Também cria um título a receber."
      >
        <Form<NovaVendaValues>
          form={form}
          layout="vertical"
          onFinish={onFinish}
          initialValues={{ valor: 0, plano: [{ modo: "percentual", valor: 100, formaPagamento: "Pix", parcelas: 1, primeiroVencimento: dayjs().format("YYYY-MM-DD") }] }}
        >
          {!clienteLivre ? (
            <Form.Item
              name="clienteId"
              label="Cliente cadastrado"
              rules={[{ required: true, message: "Selecione o cliente." }]}
              extra={
                clientes.length === 0 ? (
                  <Link href="/cadastros/clientes">Nenhum cliente. Cadastrar</Link>
                ) : null
              }
            >
              <Select
                showSearch
                optionFilterProp="label"
                placeholder="Selecione…"
                options={clientes.map((c) => ({ value: c.id, label: c.nome }))}
              />
            </Form.Item>
          ) : (
            <Form.Item name="clienteNome" label="Nome do cliente" rules={[{ required: true }]}>
              <Input placeholder="Cliente sem cadastro" />
            </Form.Item>
          )}

          <Button
            type="link"
            size="small"
            style={{ paddingInline: 0, marginBottom: 12 }}
            onClick={() => setClienteLivre((v) => !v)}
          >
            {clienteLivre ? "Usar cliente cadastrado" : "Digitar nome (sem cadastro)"}
          </Button>

          <Form.Item name="valor" label="Valor (R$)" rules={[{ required: true }, { type: "number", min: 0.01 }]}>
            <InputNumber min={0.01} step={0.01} decimalSeparator="," style={{ width: "100%" }} />
          </Form.Item>

          <Form.Item name="plano" label="Condições de recebimento">
            <PlanoPagamentoEditor total={Number(novoValor)} formaPadrao="Pix" />
          </Form.Item>

          <Button type="primary" htmlType="submit" loading={pending}>
            Registrar venda
          </Button>
        </Form>
      </CrudDialog>
    </ModuleFrame>
  );
}
