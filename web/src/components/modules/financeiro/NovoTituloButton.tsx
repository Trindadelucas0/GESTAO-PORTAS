"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button, Col, DatePicker, Form, Input, InputNumber, Row, Select, Typography } from "antd";
import dayjs, { type Dayjs } from "dayjs";
import { CrudDialog } from "@/components/patterns/CrudDialog";
import { useFeedback } from "@/lib/feedback";
import { FORMAS_PAGAMENTO } from "@/lib/financeiro";

const { Text } = Typography;

type Opt = { id: string; nome: string };

type TituloForm = {
  fornecedorId?: string;
  clienteId?: string;
  descricao: string;
  valor: number;
  categoriaId?: string;
  parcelas: number;
  data: Dayjs;
  documentoTipo?: string;
  documentoRef?: string;
  forma: string;
};

export function NovoTituloButton({
  tipo,
  fornecedores = [],
  clientes = [],
  categorias,
  action,
}: {
  tipo: "pagar" | "receber";
  fornecedores?: Opt[];
  clientes?: Opt[];
  categorias: Opt[];
  action: (formData: FormData) => Promise<void | { ok?: boolean; error?: string }>;
}) {
  const [form] = Form.useForm<TituloForm>();
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const router = useRouter();
  const feedback = useFeedback();
  const isPagar = tipo === "pagar";

  function onFinish(values: TituloForm) {
    const fd = new FormData();
    if (isPagar && values.fornecedorId) fd.set("fornecedorId", values.fornecedorId);
    if (!isPagar && values.clienteId) fd.set("clienteId", values.clienteId);
    fd.set("descricao", values.descricao);
    fd.set("valor", String(values.valor ?? 0));
    fd.set("categoriaId", values.categoriaId || "");
    fd.set("parcelas", String(values.parcelas ?? 1));
    fd.set(
      isPagar ? "primeiroVencimento" : "vencimento",
      (values.data || dayjs()).format("YYYY-MM-DD")
    );
    fd.set("documentoTipo", values.documentoTipo || "");
    fd.set("documentoRef", values.documentoRef || "");
    fd.set("forma", values.forma);
    start(async () => {
      const res = await action(fd);
      if (res && typeof res === "object" && res.ok === false) {
        feedback.error(res.error || "Erro ao lançar");
        return;
      }
      feedback.success("Título lançado");
      setOpen(false);
      form.resetFields();
      router.refresh();
    });
  }

  const docOptions = isPagar
    ? [
        { value: "boleto", label: "Boleto" },
        { value: "comprovante", label: "Comprovante" },
        { value: "nf", label: "NF" },
        { value: "outro", label: "Outro" },
      ]
    : [
        { value: "", label: "Nenhum" },
        { value: "nf", label: "NF" },
        { value: "boleto", label: "Boleto" },
        { value: "comprovante", label: "Comprovante" },
        { value: "outro", label: "Outro" },
      ];

  return (
    <>
      <Button onClick={() => setOpen(true)}>
        {isPagar ? "Novo título a pagar" : "Novo título a receber"}
      </Button>
      <CrudDialog
        open={open}
        onOpenChange={setOpen}
        title={isPagar ? "Novo título a pagar" : "Novo título a receber"}
        description={isPagar ? "Lança obrigação com fornecedor." : "Lança recebível de cliente."}
        wide
      >
        {isPagar && fornecedores.length === 0 ? (
          <Text type="secondary">
            <Link href="/cadastros/fornecedores">Cadastre um fornecedor</Link> antes de lançar.
          </Text>
        ) : (
          <Form<TituloForm>
            form={form}
            layout="vertical"
            onFinish={onFinish}
            initialValues={{
              parcelas: 1,
              valor: 0,
              data: dayjs(),
              documentoTipo: isPagar ? "boleto" : "",
              forma: isPagar ? "Boleto" : "Pix",
            }}
          >
            <Row gutter={16}>
              {isPagar ? (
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
              ) : clientes.length > 0 ? (
                <Col xs={24} md={12}>
                  <Form.Item name="clienteId" label="Cliente (opcional)">
                    <Select
                      allowClear
                      showSearch
                      optionFilterProp="label"
                      placeholder="—"
                      options={clientes.map((c) => ({ value: c.id, label: c.nome }))}
                    />
                  </Form.Item>
                </Col>
              ) : null}

              <Col xs={24} md={12}>
                <Form.Item name="descricao" label="Descrição" rules={[{ required: true }]}>
                  <Input placeholder="Descrição" />
                </Form.Item>
              </Col>
              <Col xs={24} md={12}>
                <Form.Item
                  name="valor"
                  label="Valor total (R$)"
                  rules={[{ required: true }, { type: "number", min: 0.01 }]}
                >
                  <InputNumber min={0.01} step={0.01} decimalSeparator="," style={{ width: "100%" }} />
                </Form.Item>
              </Col>
              <Col xs={24} md={12}>
                <Form.Item name="categoriaId" label="Categoria">
                  <Select
                    allowClear
                    placeholder="Sem categoria"
                    options={categorias.map((c) => ({ value: c.id, label: c.nome }))}
                  />
                </Form.Item>
              </Col>
              <Col xs={12} md={6}>
                <Form.Item name="parcelas" label="Parcelas">
                  <InputNumber min={1} style={{ width: "100%" }} />
                </Form.Item>
              </Col>
              <Col xs={12} md={6}>
                <Form.Item
                  name="data"
                  label={isPagar ? "1º vencimento" : "Vencimento"}
                  rules={[{ required: isPagar }]}
                >
                  <DatePicker format="DD/MM/YYYY" style={{ width: "100%" }} />
                </Form.Item>
              </Col>
              <Col xs={12} md={6}>
                <Form.Item name="documentoTipo" label="Documento">
                  <Select options={docOptions} />
                </Form.Item>
              </Col>
              <Col xs={12} md={6}>
                <Form.Item name="documentoRef" label="Nº referência">
                  <Input />
                </Form.Item>
              </Col>
              <Col xs={24} md={12}>
                <Form.Item name="forma" label="Forma de pagamento">
                  <Select options={FORMAS_PAGAMENTO.map((f) => ({ value: f, label: f }))} />
                </Form.Item>
              </Col>
            </Row>

            <Button type="primary" htmlType="submit" loading={pending}>
              {isPagar ? "Lançar a pagar" : "Lançar a receber"}
            </Button>
          </Form>
        )}
      </CrudDialog>
    </>
  );
}
