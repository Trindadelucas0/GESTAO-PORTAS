"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import {
  Button,
  Card,
  DatePicker,
  Empty,
  Flex,
  Form,
  Input,
  InputNumber,
  Progress,
  Select,
  Space,
  Tabs,
  Typography,
} from "antd";
import { PlusOutlined } from "@ant-design/icons";
import dayjs, { type Dayjs } from "dayjs";
import {
  ModuleFrame,
  StatusPill,
  FormCard,
  DataTable,
  KpiStrip,
  QuickLinks,
  type Column,
} from "@/components/ModuleFrame";
import { CrudDialog, DeleteButton, RowActions } from "@/components/patterns/CrudDialog";
import { useFeedback } from "@/lib/feedback";
import { money } from "@/lib/utils";

const { Text } = Typography;

type Meta = {
  id: string;
  titulo: string;
  valorMeta: number;
  inicio: string;
  fim: string;
  periodo: string;
  realizado?: number;
  progressoPct?: number;
};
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

type MetaForm = {
  titulo: string;
  periodo?: string;
  valorMeta: number;
  intervalo: [Dayjs, Dayjs];
};

type ExtratoForm = {
  data: Dayjs;
  tipo: string;
  descricao: string;
  valor: number;
};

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
  const [contaId, setContaId] = useState<string | undefined>(undefined);
  return (
    <Flex wrap gap={8} style={{ marginTop: 12 }}>
      <Select
        allowClear
        showSearch
        optionFilterProp="label"
        style={{ minWidth: 280, flex: 1 }}
        placeholder="Sem título (só marcar)"
        value={contaId}
        onChange={setContaId}
        options={contas
          .filter((c) => c.status === "pendente")
          .map((c) => ({ value: c.id, label: `${c.tipo} · ${c.descricao} · ${money(c.valor)}` }))}
      />
      <Button type="primary" loading={pending} onClick={() => onConciliar(extrato.id, contaId ?? null)}>
        Conciliar
      </Button>
    </Flex>
  );
}

export function FinanceiroExtras({ defaultTab }: { defaultTab: "metas" | "conciliacao" }) {
  const feedback = useFeedback();
  const [metaForm] = Form.useForm<MetaForm>();
  const [extratoForm] = Form.useForm<ExtratoForm>();
  const [metas, setMetas] = useState<Meta[]>([]);
  const [extratos, setExtratos] = useState<Extrato[]>([]);
  const [contas, setContas] = useState<Conta[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"metas" | "conciliacao">(defaultTab);
  const [metaOpen, setMetaOpen] = useState(false);
  const [extratoOpen, setExtratoOpen] = useState(false);
  const [pending, start] = useTransition();

  useEffect(() => {
    setTab(defaultTab);
  }, [defaultTab]);

  const load = useCallback(async () => {
    setLoading(true);
    const [extras, contasRes] = await Promise.all([
      fetch("/api/financeiro/extras").then((r) => r.json()),
      fetch("/api/financeiro/contas")
        .then((r) => (r.ok ? r.json() : []))
        .catch(() => []),
    ]);
    setMetas(extras.metas || []);
    setExtratos(extras.extratos || []);
    setContas(Array.isArray(contasRes) ? contasRes : []);
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const progressoMedio =
    metas.length === 0 ? 0 : metas.reduce((s, m) => s + (m.progressoPct || 0), 0) / metas.length;
  const extratosPendentes = extratos.filter((e) => !e.conciliado).length;

  function excluirMeta(id: string) {
    start(async () => {
      const res = await fetch("/api/financeiro/extras", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "delete_meta", id }),
      });
      if (!res.ok) {
        feedback.error("Falha ao excluir");
        return;
      }
      feedback.success("Meta excluída");
      await load();
    });
  }

  function conciliar(extratoId: string, contaId: string | null) {
    start(async () => {
      const res = await fetch("/api/financeiro/extras", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "conciliar", id: extratoId, contaId }),
      });
      if (!res.ok) {
        feedback.error("Falha ao conciliar");
        return;
      }
      feedback.success("Conciliado");
      await load();
    });
  }

  const metaColumns: Column<Meta>[] = [
    {
      title: "Meta",
      dataIndex: "titulo",
      render: (v: string) => <Text strong>{v}</Text>,
    },
    {
      title: "Período",
      key: "periodo",
      width: 190,
      render: (_, m) => m.periodo || `${m.inicio.slice(0, 10)} → ${m.fim.slice(0, 10)}`,
    },
    {
      title: "Meta R$",
      dataIndex: "valorMeta",
      align: "right",
      width: 140,
      render: (v: number) => <span className="tabular">{money(v)}</span>,
    },
    {
      title: "Realizado",
      key: "realizado",
      align: "right",
      width: 140,
      render: (_, m) => <span className="tabular">{money(m.realizado || 0)}</span>,
    },
    {
      title: "Progresso",
      key: "progresso",
      width: 170,
      render: (_, m) => (
        <Progress
          percent={Math.min(100, Math.round(m.progressoPct || 0))}
          size="small"
          strokeColor="var(--brand-red)"
        />
      ),
    },
    {
      title: "Ações",
      key: "acoes",
      align: "right",
      width: 130,
      render: (_, m) => (
        <RowActions>
          <DeleteButton
            onConfirm={() => excluirMeta(m.id)}
            title="Excluir meta?"
            description="Esta ação remove a meta do planejamento."
            loading={pending}
          />
        </RowActions>
      ),
    },
  ];

  return (
    <ModuleFrame
      title={tab === "metas" ? "Metas & planejamento" : "Conciliação bancária"}
      subtitle={
        tab === "metas"
          ? "Metas com progresso real das vendas no período."
          : "Conciliação manual: lance o extrato e vincule a um título."
      }
      actions={
        tab === "metas" ? (
          <Button type="primary" icon={<PlusOutlined />} onClick={() => setMetaOpen(true)}>
            Nova meta
          </Button>
        ) : (
          <Button type="primary" icon={<PlusOutlined />} onClick={() => setExtratoOpen(true)}>
            Lançar extrato
          </Button>
        )
      }
    >
      <QuickLinks
        links={[
          { href: "/financeiro/receber", label: "A receber" },
          { href: "/financeiro/fluxo", label: "Fluxo" },
          { href: "/vendas", label: "Vendas" },
        ]}
      />

      <KpiStrip
        items={[
          { label: "Metas", value: metas.length },
          { label: "Progresso médio", value: `${progressoMedio.toFixed(0)}%` },
          { label: "Extratos pendentes", value: extratosPendentes, tone: extratosPendentes > 0 ? "warn" : undefined },
          { label: "Extratos total", value: extratos.length },
        ]}
      />

      <Tabs
        activeKey={tab}
        onChange={(v) => setTab(v === "conciliacao" ? "conciliacao" : "metas")}
        items={[
          {
            key: "metas",
            label: "Metas",
            children: (
              <DataTable<Meta>
                rows={metas}
                columns={metaColumns}
                loading={loading}
                scrollX={900}
                empty="Nenhuma meta. Clique em Nova meta."
              />
            ),
          },
          {
            key: "conciliacao",
            label: "Conciliação",
            children:
              extratos.length === 0 ? (
                <Card>
                  <Empty
                    image={Empty.PRESENTED_IMAGE_SIMPLE}
                    description="Nenhum lançamento de extrato. Clique em Lançar extrato."
                  />
                </Card>
              ) : (
                <Space orientation="vertical" size={12} style={{ width: "100%" }}>
                  {extratos.map((e) => (
                    <FormCard key={e.id}>
                      <Flex wrap align="center" justify="space-between" gap={8}>
                        <div>
                          <Text strong style={{ display: "block" }}>
                            {e.descricao}
                          </Text>
                          <Text type="secondary">
                            {e.data.slice(0, 10)} · {e.tipo} · {money(e.valor)}
                          </Text>
                        </div>
                        <StatusPill tone={e.conciliado ? "ok" : "warn"}>
                          {e.conciliado ? "conciliado" : "pendente"}
                        </StatusPill>
                      </Flex>
                      {!e.conciliado ? (
                        <ConciliarRow
                          extrato={e}
                          contas={contas}
                          pending={pending}
                          onConciliar={conciliar}
                        />
                      ) : null}
                    </FormCard>
                  ))}
                </Space>
              ),
          },
        ]}
      />

      <CrudDialog
        open={metaOpen}
        onOpenChange={setMetaOpen}
        title="Nova meta"
        description="Progresso calculado pelas vendas no período."
      >
        <Form<MetaForm>
          form={metaForm}
          layout="vertical"
          initialValues={{ valorMeta: 0 }}
          onFinish={(values) => {
            const [inicio, fim] = values.intervalo || [];
            start(async () => {
              const res = await fetch("/api/financeiro/extras", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  action: "meta",
                  titulo: values.titulo.trim(),
                  periodo: values.periodo || "",
                  valorMeta: values.valorMeta,
                  inicio: inicio.format("YYYY-MM-DD"),
                  fim: fim.format("YYYY-MM-DD"),
                }),
              });
              if (!res.ok) {
                const d = await res.json().catch(() => ({}));
                feedback.error(d.error || "Falha ao criar meta");
                return;
              }
              feedback.success("Meta criada");
              setMetaOpen(false);
              metaForm.resetFields();
              await load();
            });
          }}
        >
          <Form.Item name="titulo" label="Título" rules={[{ required: true }]}>
            <Input placeholder="Meta mensal de vendas" />
          </Form.Item>
          <Form.Item name="periodo" label="Período (rótulo)">
            <Input placeholder="Jul/2026" />
          </Form.Item>
          <Form.Item
            name="valorMeta"
            label="Valor meta (R$)"
            rules={[{ required: true }, { type: "number", min: 0.01 }]}
          >
            <InputNumber min={0.01} step={0.01} decimalSeparator="," style={{ width: "100%" }} />
          </Form.Item>
          <Form.Item name="intervalo" label="Início e fim" rules={[{ required: true }]}>
            <DatePicker.RangePicker format="DD/MM/YYYY" style={{ width: "100%" }} />
          </Form.Item>
          <Button type="primary" htmlType="submit" loading={pending}>
            Salvar meta
          </Button>
        </Form>
      </CrudDialog>

      <CrudDialog
        open={extratoOpen}
        onOpenChange={setExtratoOpen}
        title="Lançar extrato"
        description="Depois vincule a um título pendente."
      >
        <Form<ExtratoForm>
          form={extratoForm}
          layout="vertical"
          initialValues={{ data: dayjs(), tipo: "credito", valor: 0 }}
          onFinish={(values) => {
            start(async () => {
              const res = await fetch("/api/financeiro/extras", {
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
              if (!res.ok) {
                feedback.error("Falha ao lançar extrato");
                return;
              }
              feedback.success("Extrato lançado");
              setExtratoOpen(false);
              extratoForm.resetFields();
              await load();
            });
          }}
        >
          <Form.Item name="data" label="Data" rules={[{ required: true }]}>
            <DatePicker format="DD/MM/YYYY" style={{ width: "100%" }} />
          </Form.Item>
          <Form.Item name="tipo" label="Tipo">
            <Select
              options={[
                { value: "credito", label: "Crédito" },
                { value: "debito", label: "Débito" },
              ]}
            />
          </Form.Item>
          <Form.Item name="descricao" label="Descrição" rules={[{ required: true }]}>
            <Input placeholder="PIX recebido — Cliente X" />
          </Form.Item>
          <Form.Item
            name="valor"
            label="Valor"
            rules={[{ required: true }, { type: "number", min: 0.01 }]}
          >
            <InputNumber min={0.01} step={0.01} decimalSeparator="," style={{ width: "100%" }} />
          </Form.Item>
          <Button type="primary" htmlType="submit" loading={pending}>
            Lançar
          </Button>
        </Form>
      </CrudDialog>
    </ModuleFrame>
  );
}
