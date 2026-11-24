"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Button,
  Checkbox,
  Col,
  DatePicker,
  Flex,
  Form,
  Input,
  InputNumber,
  Modal,
  Row,
  Select,
} from "antd";
import { MinusOutlined, PlusOutlined } from "@ant-design/icons";
import dayjs, { type Dayjs } from "dayjs";
import { FORMAS_PAGAMENTO } from "@/lib/financeiro";
import { actionLancarRapido } from "@/models/services/financeiroActions";
import { PlanoContaSelect, type PlanoContaOption } from "@/components/modules/financeiro/FinanceiroDashboard";

type Opt = { id: string; nome: string };

type Props = {
  categorias: PlanoContaOption[];
  contasCaixa: Opt[];
  clientes?: Opt[];
  fornecedores?: Opt[];
  defaultTipo?: "receber" | "pagar";
  showBoth?: boolean;
};

type RapidoForm = {
  valor: number;
  descricao: string;
  vencimento: Dayjs;
  forma: string;
  categoriaId?: string;
  contaCaixaId?: string;
  clienteId?: string;
  fornecedorId?: string;
  jaLiquidado: boolean;
};

export function LancarRapidoButtons({
  categorias,
  contasCaixa,
  clientes = [],
  fornecedores = [],
  defaultTipo = "receber",
  showBoth = true,
}: Props) {
  const [form] = Form.useForm<RapidoForm>();
  const [open, setOpen] = useState(false);
  const [tipo, setTipo] = useState<"receber" | "pagar">(defaultTipo);
  const [pending, start] = useTransition();
  const router = useRouter();

  function openAs(t: "receber" | "pagar") {
    setTipo(t);
    form.resetFields();
    setOpen(true);
  }

  function onFinish(values: RapidoForm) {
    const fd = new FormData();
    fd.set("tipo", tipo);
    fd.set("valor", String(values.valor ?? 0));
    fd.set("descricao", values.descricao);
    fd.set("vencimento", (values.vencimento || dayjs()).format("YYYY-MM-DD"));
    fd.set("forma", values.forma);
    fd.set("categoriaId", values.categoriaId || "");
    fd.set("contaCaixaId", values.contaCaixaId || "");
    if (values.clienteId) fd.set("clienteId", values.clienteId);
    if (values.fornecedorId) fd.set("fornecedorId", values.fornecedorId);
    if (values.jaLiquidado) fd.set("jaLiquidado", "true");
    start(async () => {
      const res = await actionLancarRapido(fd);
      if (res?.ok) {
        setOpen(false);
        form.resetFields();
        router.refresh();
      }
    });
  }

  const moreHref = tipo === "receber" ? "/financeiro/receber?novo=1" : "/financeiro/pagar?novo=1";
  const direcao = tipo === "receber" ? "entrada" : "saida";
  const contasDoTipo = categorias.filter((conta) => conta.tipo === direcao || conta.tipo === "ambos");

  return (
    <>
      <Flex wrap gap={8}>
        {showBoth || defaultTipo === "receber" ? (
          <Button type="primary" icon={<PlusOutlined />} onClick={() => openAs("receber")}>
            Entrada
          </Button>
        ) : null}
        {showBoth || defaultTipo === "pagar" ? (
          <Button icon={<MinusOutlined />} onClick={() => openAs("pagar")}>
            Saída
          </Button>
        ) : null}
      </Flex>

      <Modal
        open={open}
        onCancel={() => setOpen(false)}
        title={tipo === "receber" ? "Lançamento rápido — Entrada" : "Lançamento rápido — Saída"}
        okText="Salvar"
        cancelText="Cancelar"
        confirmLoading={pending}
        onOk={() => form.submit()}
        footer={(_, { OkBtn, CancelBtn }) => (
          <Flex align="center" justify="space-between">
            <Link href={moreHref} onClick={() => setOpen(false)}>Mais opções de pagamento</Link>
            <Flex gap={8}>
              <CancelBtn />
              <OkBtn />
            </Flex>
          </Flex>
        )}
      >
        <p style={{ color: "var(--text-muted)", marginBottom: 16 }}>
          Valor e descrição bastam. Demais campos são opcionais.
        </p>
        <Form<RapidoForm>
          form={form}
          layout="vertical"
          onFinish={onFinish}
          initialValues={{
            valor: 0,
            vencimento: dayjs(),
            forma: "Pix",
            contaCaixaId: contasCaixa[0]?.id || "",
            jaLiquidado: true,
          }}
        >
          <Form.Item
            name="valor"
            label="Valor (R$)"
            rules={[{ required: true }, { type: "number", min: 0.01 }]}
          >
            <InputNumber
              autoFocus
              min={0.01}
              step={0.01}
              decimalSeparator=","
              style={{ width: "100%" }}
            />
          </Form.Item>
          <Form.Item name="descricao" label="Descrição" rules={[{ required: true }]}>
            <Input placeholder="Ex.: Pix cliente / Aluguel" />
          </Form.Item>
          <Row gutter={12}>
            <Col span={12}>
              <Form.Item name="vencimento" label="Vencimento">
                <DatePicker format="DD/MM/YYYY" style={{ width: "100%" }} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="forma" label="Forma">
                <Select options={FORMAS_PAGAMENTO.map((f) => ({ value: f, label: f }))} />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item name="categoriaId" label="Plano de contas">
            <PlanoContaSelect contas={contasDoTipo} placeholder="Escolha pela finalidade" />
          </Form.Item>
          <Form.Item name="contaCaixaId" label="Conta (caixa/banco)">
            <Select
              allowClear
              placeholder="Não informar"
              options={contasCaixa.map((c) => ({ value: c.id, label: c.nome }))}
            />
          </Form.Item>
          {tipo === "receber" && clientes.length > 0 ? (
            <Form.Item name="clienteId" label="Cliente (opcional)">
              <Select
                allowClear
                showSearch
                optionFilterProp="label"
                placeholder="—"
                options={clientes.map((c) => ({ value: c.id, label: c.nome }))}
              />
            </Form.Item>
          ) : null}
          {tipo === "pagar" && fornecedores.length > 0 ? (
            <Form.Item name="fornecedorId" label="Fornecedor (opcional)">
              <Select
                allowClear
                showSearch
                optionFilterProp="label"
                placeholder="—"
                options={fornecedores.map((f) => ({ value: f.id, label: f.nome }))}
              />
            </Form.Item>
          ) : null}
          <Form.Item name="jaLiquidado" valuePropName="checked">
            <Checkbox>Já {tipo === "receber" ? "recebido" : "pago"} agora</Checkbox>
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
}
