"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button, Form, Input, InputNumber, Select, Typography } from "antd";
import { SimpleList } from "@/components/ui/SimpleList";
import { PlusOutlined } from "@ant-design/icons";
import {
  ModuleFrame,
  FormCard,
  KpiStrip,
  DataTable,
  QuickLinks,
  type Column,
} from "@/components/ModuleFrame";
import { CrudDialog } from "@/components/patterns/CrudDialog";
import { useFeedback } from "@/lib/feedback";
import { TIPOS_CONTA_CAIXA } from "@/lib/financeiro";
import { money } from "@/lib/utils";

const { Text } = Typography;

type Saldo = { id: string; nome: string; tipo: string; saldoInicial: number; saldo: number };
type Cat = { id: string; nome: string; tipo: string; ativo: boolean };

type ContaForm = { nome: string; tipo: string; saldoInicial: number };
type CategoriaForm = { nome: string; tipo: string };

export function ContasClient({
  saldos,
  categorias,
  total,
  criarConta,
  criarCategoria,
}: {
  saldos: Saldo[];
  categorias: Cat[];
  total: number;
  criarConta: (formData: FormData) => Promise<void>;
  criarCategoria: (formData: FormData) => Promise<void>;
}) {
  const router = useRouter();
  const feedback = useFeedback();
  const [formConta] = Form.useForm<ContaForm>();
  const [formCat] = Form.useForm<CategoriaForm>();
  const [openConta, setOpenConta] = useState(false);
  const [openCat, setOpenCat] = useState(false);
  const [pending, start] = useTransition();
  const tipoLabel = Object.fromEntries(TIPOS_CONTA_CAIXA.map((t) => [t.value, t.label]));

  const columns: Column<Saldo>[] = [
    {
      title: "Conta",
      dataIndex: "nome",
      render: (v: string) => <Text strong>{v}</Text>,
    },
    {
      title: "Tipo",
      dataIndex: "tipo",
      width: 160,
      render: (t: string) => <Text type="secondary">{tipoLabel[t] || t}</Text>,
    },
    {
      title: "Saldo inicial",
      dataIndex: "saldoInicial",
      align: "right",
      width: 150,
      render: (v: number) => <span className="tabular">{money(v)}</span>,
    },
    {
      title: "Saldo atual",
      dataIndex: "saldo",
      align: "right",
      width: 160,
      render: (v: number) => (
        <Text strong className="tabular" type={v < 0 ? "danger" : undefined}>
          {money(v)}
        </Text>
      ),
    },
  ];

  return (
    <ModuleFrame
      title="Contas e categorias"
      subtitle="Caixa, banco e cartão — e categorias financeiras personalizáveis."
      actions={
        <>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => setOpenConta(true)}>
            Nova conta
          </Button>
          <Button icon={<PlusOutlined />} onClick={() => setOpenCat(true)}>
            Nova categoria
          </Button>
        </>
      }
    >
      <QuickLinks
        links={[
          { href: "/financeiro/fluxo", label: "Fluxo de caixa" },
          { href: "/financeiro/relatorios", label: "Relatórios" },
          { href: "/financeiro/receber", label: "A receber" },
          { href: "/financeiro/pagar", label: "A pagar" },
        ]}
      />

      <KpiStrip
        items={[
          { label: "Saldo total", value: money(total), hint: `${saldos.length} contas ativas` },
          ...saldos.slice(0, 3).map((c) => ({
            label: c.nome,
            value: money(c.saldo),
            hint: tipoLabel[c.tipo] || c.tipo,
          })),
        ]}
      />

      <FormCard title="Quanto tenho em cada lugar">
        <DataTable<Saldo>
          rows={saldos}
          columns={columns}
          scrollX={600}
          empty="Nenhuma conta. Clique em Nova conta."
        />
      </FormCard>

      <FormCard title="Categorias">
        <SimpleList
          items={categorias}
          empty="Nenhuma categoria. Clique em Nova categoria."
          renderItem={(c) => (
            <>
              <Text strong>{c.nome}</Text>
              <Text type="secondary">
                {c.tipo}
                {!c.ativo ? " · inativa" : ""}
              </Text>
            </>
          )}
        />
      </FormCard>

      <CrudDialog open={openConta} onOpenChange={setOpenConta} title="Nova conta">
        <Form<ContaForm>
          form={formConta}
          layout="vertical"
          initialValues={{ tipo: "banco", saldoInicial: 0 }}
          onFinish={(values) => {
            const fd = new FormData();
            fd.set("nome", values.nome);
            fd.set("tipo", values.tipo);
            fd.set("saldoInicial", String(values.saldoInicial ?? 0));
            start(async () => {
              await criarConta(fd);
              feedback.success("Conta criada");
              setOpenConta(false);
              formConta.resetFields();
              router.refresh();
            });
          }}
        >
          <Form.Item name="nome" label="Nome" rules={[{ required: true }]}>
            <Input placeholder="Ex.: Banco Itaú" />
          </Form.Item>
          <Form.Item name="tipo" label="Tipo">
            <Select options={TIPOS_CONTA_CAIXA.map((t) => ({ value: t.value, label: t.label }))} />
          </Form.Item>
          <Form.Item name="saldoInicial" label="Saldo inicial (R$)">
            <InputNumber step={0.01} decimalSeparator="," style={{ width: "100%" }} />
          </Form.Item>
          <Button type="primary" htmlType="submit" loading={pending}>
            Criar conta
          </Button>
        </Form>
      </CrudDialog>

      <CrudDialog open={openCat} onOpenChange={setOpenCat} title="Nova categoria">
        <Form<CategoriaForm>
          form={formCat}
          layout="vertical"
          initialValues={{ tipo: "ambos" }}
          onFinish={(values) => {
            const fd = new FormData();
            fd.set("nome", values.nome);
            fd.set("tipo", values.tipo);
            start(async () => {
              await criarCategoria(fd);
              feedback.success("Categoria criada");
              setOpenCat(false);
              formCat.resetFields();
              router.refresh();
            });
          }}
        >
          <Form.Item name="nome" label="Nome" rules={[{ required: true }]}>
            <Input placeholder="Ex.: Energia" />
          </Form.Item>
          <Form.Item name="tipo" label="Tipo">
            <Select
              options={[
                { value: "entrada", label: "Entrada (receita)" },
                { value: "saida", label: "Saída (despesa)" },
                { value: "ambos", label: "Ambos" },
              ]}
            />
          </Form.Item>
          <Button type="primary" htmlType="submit" loading={pending}>
            Criar categoria
          </Button>
        </Form>
      </CrudDialog>
    </ModuleFrame>
  );
}
