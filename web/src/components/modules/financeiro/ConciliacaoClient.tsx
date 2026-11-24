"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import {
  Alert,
  Button,
  Card,
  DatePicker,
  Empty,
  Flex,
  Form,
  Input,
  InputNumber,
  Select,
  Space,
  Typography,
} from "antd";
import { PlusOutlined } from "@ant-design/icons";
import dayjs, { type Dayjs } from "dayjs";
import { FormCard, KpiStrip, ModuleFrame, QuickLinks, StatusPill } from "@/components/ModuleFrame";
import { CrudDialog } from "@/components/patterns/CrudDialog";
import { useFeedback } from "@/lib/feedback";
import { money } from "@/lib/utils";

const { Text } = Typography;

type Extrato = {
  id: string;
  data: string;
  descricao: string;
  valor: number;
  tipo: string;
  conciliado: boolean;
  contaId?: string | null;
};
type Conta = { id: string; descricao: string; valor: number; status: string; tipo: string };
type ExtratoForm = { data: Dayjs; tipo: string; descricao: string; valor: number };

function ConciliarRow({
  extrato,
  contas,
  pending,
  onConciliar,
}: {
  extrato: Extrato;
  contas: Conta[];
  pending: boolean;
  onConciliar: (extratoId: string, contaId: string | null) => void;
}) {
  const [contaId, setContaId] = useState<string | undefined>();
  return (
    <Flex wrap gap={8} style={{ marginTop: 12 }}>
      <Select
        allowClear
        showSearch
        optionFilterProp="label"
        style={{ minWidth: 240, flex: 1 }}
        placeholder="Sem título (só marcar)"
        value={contaId}
        onChange={setContaId}
        options={contas
          .filter((conta) => conta.status === "pendente")
          .map((conta) => ({ value: conta.id, label: `${conta.tipo} · ${conta.descricao} · ${money(conta.valor)}` }))}
      />
      <Button type="primary" loading={pending} onClick={() => onConciliar(extrato.id, contaId ?? null)}>
        Conciliar
      </Button>
    </Flex>
  );
}

export function ConciliacaoClient() {
  const feedback = useFeedback();
  const [form] = Form.useForm<ExtratoForm>();
  const [extratos, setExtratos] = useState<Extrato[]>([]);
  const [contas, setContas] = useState<Conta[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [pending, start] = useTransition();

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [extrasResponse, contasResponse] = await Promise.all([
        fetch("/api/financeiro/extras"),
        fetch("/api/financeiro/contas"),
      ]);
      const extras = await extrasResponse.json().catch(() => ({}));
      const contasPayload = await contasResponse.json().catch(() => []);
      if (!extrasResponse.ok) throw new Error(extras.error || "Não foi possível carregar a conciliação.");
      setExtratos(extras.extratos || []);
      setContas(contasResponse.ok && Array.isArray(contasPayload) ? contasPayload : []);
    } catch (loadError) {
      setError((loadError as Error).message || "Não foi possível carregar a conciliação.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  function conciliar(extratoId: string, contaId: string | null) {
    start(async () => {
      const response = await fetch("/api/financeiro/extras", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "conciliar", id: extratoId, contaId }),
      });
      if (!response.ok) {
        const payload = await response.json().catch(() => ({}));
        feedback.error(payload.error || "Falha ao conciliar");
        return;
      }
      feedback.success("Conciliado");
      await load();
    });
  }

  const pendentes = extratos.filter((extrato) => !extrato.conciliado).length;
  const conciliados = extratos.length - pendentes;

  return (
    <ModuleFrame
      title="Conciliação bancária"
      subtitle="Lance movimentos do extrato e vincule cada item a um título financeiro."
      actions={<Button type="primary" icon={<PlusOutlined />} onClick={() => setDialogOpen(true)}>Lançar extrato</Button>}
    >
      <QuickLinks links={[{ href: "/financeiro/receber", label: "A receber" }, { href: "/financeiro/fluxo", label: "Fluxo" }, { href: "/financeiro/metas", label: "Metas" }]} />
      <KpiStrip items={[
        { label: "Extratos pendentes", value: pendentes, tone: pendentes > 0 ? "warn" : undefined },
        { label: "Extratos conciliados", value: conciliados, tone: conciliados > 0 ? "ok" : undefined },
        { label: "Extratos total", value: extratos.length },
      ]} />

      {error ? (
        <Alert
          type="error"
          showIcon
          message="Não foi possível carregar a conciliação"
          description={error}
          action={<Button onClick={() => void load()}>Tentar novamente</Button>}
          style={{ marginBottom: 16 }}
        />
      ) : null}

      {extratos.length === 0 && !loading ? (
        <Card>
          <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Nenhum lançamento de extrato.">
            <Button type="primary" icon={<PlusOutlined />} onClick={() => setDialogOpen(true)}>Lançar extrato</Button>
          </Empty>
        </Card>
      ) : (
        <Space orientation="vertical" size={12} style={{ width: "100%" }}>
          {extratos.map((extrato) => (
            <FormCard key={extrato.id}>
              <Flex wrap align="center" justify="space-between" gap={8}>
                <div>
                  <Text strong style={{ display: "block" }}>{extrato.descricao}</Text>
                  <Text type="secondary">{extrato.data.slice(0, 10)} · {extrato.tipo} · {money(extrato.valor)}</Text>
                </div>
                <StatusPill tone={extrato.conciliado ? "ok" : "warn"}>
                  {extrato.conciliado ? "conciliado" : "pendente"}
                </StatusPill>
              </Flex>
              {!extrato.conciliado ? (
                <ConciliarRow extrato={extrato} contas={contas} pending={pending} onConciliar={conciliar} />
              ) : null}
            </FormCard>
          ))}
        </Space>
      )}

      <CrudDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        title="Lançar extrato"
        description="Depois vincule o movimento a um título pendente."
      >
        <Form<ExtratoForm>
          form={form}
          layout="vertical"
          initialValues={{ data: dayjs(), tipo: "credito", valor: 0 }}
          onFinish={(values) => {
            start(async () => {
              const response = await fetch("/api/financeiro/extras", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  action: "extrato",
                  data: values.data.format("YYYY-MM-DD"),
                  descricao: values.descricao.trim(),
                  valor: values.valor,
                  tipo: values.tipo,
                }),
              });
              if (!response.ok) {
                const payload = await response.json().catch(() => ({}));
                feedback.error(payload.error || "Falha ao lançar extrato");
                return;
              }
              feedback.success("Extrato lançado");
              setDialogOpen(false);
              form.resetFields();
              await load();
            });
          }}
        >
          <Form.Item name="data" label="Data" rules={[{ required: true, message: "Informe a data." }]}>
            <DatePicker format="DD/MM/YYYY" style={{ width: "100%" }} />
          </Form.Item>
          <Form.Item name="tipo" label="Tipo">
            <Select options={[{ value: "credito", label: "Crédito" }, { value: "debito", label: "Débito" }]} />
          </Form.Item>
          <Form.Item name="descricao" label="Descrição" rules={[{ required: true, message: "Informe a descrição." }]}>
            <Input placeholder="PIX recebido — Cliente X" maxLength={200} />
          </Form.Item>
          <Form.Item name="valor" label="Valor" rules={[{ required: true }, { type: "number", min: 0.01 }]}>
            <InputNumber min={0.01} step={0.01} decimalSeparator="," style={{ width: "100%" }} />
          </Form.Item>
          <Button type="primary" htmlType="submit" loading={pending} disabled={pending}>Lançar</Button>
        </Form>
      </CrudDialog>
    </ModuleFrame>
  );
}
