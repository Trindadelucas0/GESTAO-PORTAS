"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Alert,
  Button,
  Card,
  Col,
  DatePicker,
  Empty,
  Form,
  Input,
  InputNumber,
  Row,
  Select,
  Typography,
} from "antd";
import { PlusOutlined } from "@ant-design/icons";
import dayjs, { type Dayjs } from "dayjs";
import {
  ModuleFrame,
  DataTable,
  QuickLinks,
  KpiStrip,
  type Column,
} from "@/components/ModuleFrame";
import { CrudDialog, ListToolbar } from "@/components/patterns/CrudDialog";
import { useFeedback } from "@/lib/feedback";
import { money } from "@/lib/utils";

const { Text } = Typography;

/** Preview local — espelha splitParcelas do servidor (sem importar Prisma). */
function previewParcelas(valorTotal: number, n: number): number[] {
  const total = Math.round(valorTotal * 100);
  const partes = Math.max(1, Math.floor(n) || 1);
  const base = Math.floor(total / partes);
  const valores: number[] = [];
  let soma = 0;
  for (let i = 0; i < partes - 1; i++) {
    valores.push(base / 100);
    soma += base;
  }
  valores.push((total - soma) / 100);
  return valores;
}

type Forn = { id: string; nome: string };
type Compra = {
  id: string;
  numero: string;
  fornecedor: string;
  formaPagamento: string;
  documentoTipo: string | null;
  documentoRef: string | null;
  parcelas: number;
  valor: number;
};

type CompraForm = {
  fornecedorId: string;
  numero?: string;
  valor: number;
  forma: string;
  parcelas: number;
  primeiroVencimento: Dayjs;
  documentoTipo: string;
  documentoRef?: string;
  item?: string;
  qtd?: number;
};

export function ComprasClient({
  compras,
  fornecedores,
  novaCompra,
}: {
  compras: Compra[];
  fornecedores: Forn[];
  novaCompra: (formData: FormData) => Promise<{ ok: boolean; error?: string }>;
}) {
  const router = useRouter();
  const feedback = useFeedback();
  const [form] = Form.useForm<CompraForm>();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [pending, start] = useTransition();

  const valor = Form.useWatch("valor", form) ?? 0;
  const parcelas = Form.useWatch("parcelas", form) ?? 1;
  const previewVals = previewParcelas(Number(valor) || 0, Number(parcelas) || 1);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return compras;
    return compras.filter(
      (c) =>
        c.fornecedor.toLowerCase().includes(q) ||
        c.numero.toLowerCase().includes(q) ||
        c.formaPagamento.toLowerCase().includes(q)
    );
  }, [compras, search]);

  function onFinish(values: CompraForm) {
    const fd = new FormData();
    fd.set("fornecedorId", values.fornecedorId);
    fd.set("numero", values.numero || "");
    fd.set("valor", String(values.valor ?? 0));
    fd.set("forma", values.forma || "Boleto");
    fd.set("parcelas", String(values.parcelas ?? 1));
    fd.set("primeiroVencimento", (values.primeiroVencimento || dayjs()).format("YYYY-MM-DD"));
    fd.set("documentoTipo", values.documentoTipo || "boleto");
    fd.set("documentoRef", values.documentoRef || "");
    fd.set("item", values.item || "Material geral");
    fd.set("qtd", String(values.qtd ?? 1));
    start(async () => {
      const res = await novaCompra(fd);
      if (!res.ok) {
        feedback.error(res.error || "Erro ao registrar");
        return;
      }
      feedback.success("Compra registrada");
      setOpen(false);
      form.resetFields();
      router.refresh();
    });
  }

  const columns: Column<Compra>[] = [
    {
      title: "Compra",
      key: "compra",
      render: (_, c) => (
        <div>
          <Text strong style={{ display: "block" }}>
            {c.numero || "s/n"} · {c.fornecedor}
          </Text>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {c.formaPagamento}
          </Text>
        </div>
      ),
    },
    {
      title: "Documento",
      key: "doc",
      width: 200,
      render: (_, c) => (
        <span style={{ textTransform: "capitalize" }}>
          {c.documentoTipo || "—"}
          {c.documentoRef ? ` · ${c.documentoRef}` : ""}
        </span>
      ),
    },
    {
      title: "Parcelas",
      dataIndex: "parcelas",
      align: "center",
      width: 110,
      render: (v: number) => <span className="tabular">{v}×</span>,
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
  ];

  return (
    <ModuleFrame
      title="Compras"
      subtitle="Gera contas a pagar parceladas e entrada no estoque."
      actions={
        <Button
          type="primary"
          icon={<PlusOutlined />}
          disabled={fornecedores.length === 0}
          onClick={() => setOpen(true)}
        >
          Nova compra
        </Button>
      }
    >
      <QuickLinks
        links={[
          { href: "/cadastros/fornecedores", label: "Cadastrar fornecedor" },
          { href: "/financeiro/pagar", label: "Contas a pagar" },
          { href: "/estoque", label: "Estoque" },
        ]}
      />

      <KpiStrip
        items={[
          { label: "Total compras", value: compras.length },
          { label: "Valor total", value: money(compras.reduce((s, c) => s + c.valor, 0)) },
          { label: "Fornecedores", value: fornecedores.length },
        ]}
      />

      {fornecedores.length === 0 ? (
        <Card>
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description="Cadastre um fornecedor antes de lançar compras."
          >
            <Link href="/cadastros/fornecedores">
              <Button type="primary">Ir para fornecedores</Button>
            </Link>
          </Empty>
        </Card>
      ) : (
        <>
          <ListToolbar search={search} onSearchChange={setSearch} searchPlaceholder="Buscar compra…" />
          <DataTable<Compra>
            rows={filtered}
            columns={columns}
            empty={compras.length === 0 ? "Nenhuma compra. Clique em Nova compra." : "Nenhum resultado."}
          />
        </>
      )}

      <CrudDialog
        open={open}
        onOpenChange={setOpen}
        title="Nova compra"
        description="Gera parcelas a pagar e atualiza o estoque."
        wide
      >
        <Form<CompraForm>
          form={form}
          layout="vertical"
          onFinish={onFinish}
          initialValues={{
            forma: "Boleto",
            parcelas: 1,
            documentoTipo: "boleto",
            item: "Material geral",
            qtd: 1,
            valor: 0,
            primeiroVencimento: dayjs(),
          }}
        >
          {Number(valor) > 0 ? (
            <Alert
              type="info"
              showIcon
              style={{ marginBottom: 16 }}
              message={`Parcelamento: ${previewVals.length}× de ${money(previewVals[0])}`}
              description={
                previewVals.length > 1
                  ? `Última parcela: ${money(previewVals[previewVals.length - 1])}`
                  : undefined
              }
            />
          ) : null}

          <Row gutter={16}>
            <Col xs={24} md={12}>
              <Form.Item name="fornecedorId" label="Fornecedor" rules={[{ required: true }]}>
                <Select
                  showSearch
                  optionFilterProp="label"
                  placeholder="Selecione…"
                  options={fornecedores.map((f) => ({ value: f.id, label: f.nome }))}
                />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item name="numero" label="Número / NF">
                <Input />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item name="valor" label="Valor total" rules={[{ required: true }]}>
                <InputNumber min={0} step={0.01} decimalSeparator="," style={{ width: "100%" }} />
              </Form.Item>
            </Col>
            <Col xs={12} md={6}>
              <Form.Item name="forma" label="Forma">
                <Select
                  options={["Boleto", "Pix", "Transferência", "Cartão", "Dinheiro"].map((f) => ({
                    value: f,
                    label: f,
                  }))}
                />
              </Form.Item>
            </Col>
            <Col xs={12} md={6}>
              <Form.Item name="parcelas" label="Parcelas">
                <InputNumber min={1} max={60} style={{ width: "100%" }} />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item name="primeiroVencimento" label="1º vencimento" rules={[{ required: true }]}>
                <DatePicker format="DD/MM/YYYY" style={{ width: "100%" }} />
              </Form.Item>
            </Col>
            <Col xs={12} md={6}>
              <Form.Item name="documentoTipo" label="Documento">
                <Select
                  options={[
                    { value: "boleto", label: "Boleto" },
                    { value: "comprovante", label: "Comprovante" },
                    { value: "nf", label: "NF" },
                    { value: "outro", label: "Outro" },
                  ]}
                />
              </Form.Item>
            </Col>
            <Col xs={12} md={6}>
              <Form.Item name="documentoRef" label="Nº boleto / comprovante">
                <Input placeholder="Referência" />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item name="item" label="Item (estoque)">
                <Input />
              </Form.Item>
            </Col>
            <Col xs={12} md={6}>
              <Form.Item name="qtd" label="Quantidade">
                <InputNumber min={0} style={{ width: "100%" }} />
              </Form.Item>
            </Col>
          </Row>

          <Button type="primary" htmlType="submit" loading={pending}>
            Registrar compra
          </Button>
        </Form>
      </CrudDialog>
    </ModuleFrame>
  );
}
