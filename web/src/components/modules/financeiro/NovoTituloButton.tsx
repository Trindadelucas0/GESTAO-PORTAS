"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button, Col, Form, Input, InputNumber, Row, Select, Typography } from "antd";
import dayjs from "dayjs";
import { CrudDialog } from "@/components/patterns/CrudDialog";
import { useFeedback } from "@/lib/feedback";
import { PlanoPagamentoEditor } from "@/components/modules/financeiro/PlanoPagamentoEditor";
import type { PlanoPagamentoParte } from "@/lib/planoPagamento";
import { PlanoContaSelect, type PlanoContaOption } from "@/components/modules/financeiro/FinanceiroDashboard";

const { Text } = Typography;

type Opt = { id: string; nome: string };

type TituloForm = {
  fornecedorId?: string;
  clienteId?: string;
  descricao: string;
  valor: number;
  categoriaId?: string;
  documentoTipo?: string;
  documentoRef?: string;
  plano: PlanoPagamentoParte[];
};

export function NovoTituloButton({
  tipo,
  fornecedores = [],
  clientes = [],
  categorias,
  action,
  initialOpen = false,
}: {
  tipo: "pagar" | "receber";
  fornecedores?: Opt[];
  clientes?: Opt[];
  categorias: PlanoContaOption[];
  action: (formData: FormData) => Promise<void | { ok?: boolean; error?: string }>;
  initialOpen?: boolean;
}) {
  const [form] = Form.useForm<TituloForm>();
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const router = useRouter();
  const feedback = useFeedback();
  const isPagar = tipo === "pagar";
  const valorTotal = Form.useWatch("valor", form) || 0;

  useEffect(() => {
    if (initialOpen) setOpen(true);
  }, [initialOpen]);

  function onFinish(values: TituloForm) {
    const fd = new FormData();
    if (isPagar && values.fornecedorId) fd.set("fornecedorId", values.fornecedorId);
    if (!isPagar && values.clienteId) fd.set("clienteId", values.clienteId);
    fd.set("descricao", values.descricao);
    fd.set("valor", String(values.valor ?? 0));
    fd.set("categoriaId", values.categoriaId || "");
    fd.set(
      isPagar ? "primeiroVencimento" : "vencimento",
      values.plano?.[0]?.primeiroVencimento || dayjs().format("YYYY-MM-DD")
    );
    fd.set("documentoTipo", values.documentoTipo || "");
    fd.set("documentoRef", values.documentoRef || "");
    fd.set("plano", JSON.stringify(values.plano));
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
        {isPagar ? "Novo título a pagar com condições" : "Novo título a receber com condições"}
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
              valor: 0,
              documentoTipo: isPagar ? "boleto" : "",
              plano: [{
                modo: "percentual",
                valor: 100,
                formaPagamento: isPagar ? "Boleto" : "Pix",
                parcelas: 1,
                primeiroVencimento: dayjs().format("YYYY-MM-DD"),
              }],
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
                <Form.Item name="categoriaId" label="Plano de contas">
                  <PlanoContaSelect contas={categorias} placeholder="Escolha pela finalidade" />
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
              <Col xs={24}>
                <Form.Item name="plano" label="Condições de pagamento" rules={[{ required: true }]}>
                  <PlanoPagamentoEditor total={Number(valorTotal)} formaPadrao={isPagar ? "Boleto" : "Pix"} />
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
