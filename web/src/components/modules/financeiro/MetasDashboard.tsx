"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Alert,
  Button,
  Card,
  Col,
  DatePicker,
  Empty,
  Flex,
  Form,
  Grid,
  Input,
  InputNumber,
  Progress,
  Row,
  Select,
  Skeleton,
  Space,
  Statistic,
  Tag,
  Typography,
} from "antd";
import { PlusOutlined } from "@ant-design/icons";
import type { Dayjs } from "dayjs";
import { ModuleFrame, KpiStrip, QuickLinks, DataTable, type Column } from "@/components/ModuleFrame";
import { CrudDialog, DeleteButton, RowActions } from "@/components/patterns/CrudDialog";
import { useFeedback } from "@/lib/feedback";
import { money } from "@/lib/utils";
import type { MetaDashboardItem, MetaStatus, MetasDashboardPayload } from "@/models/services/metasDashboard";
import { MetaEvolutionChart, MetasOverviewCharts } from "./MetasCharts";

const { Text, Title } = Typography;

type MetaForm = {
  titulo: string;
  periodo?: string;
  valorMeta: number;
  intervalo: [Dayjs, Dayjs];
};

const STATUS_META: Record<MetaStatus, { label: string; color: string }> = {
  agendada: { label: "Agendada", color: "default" },
  em_andamento: { label: "Em andamento", color: "warning" },
  atingida: { label: "Atingida", color: "success" },
  encerrada: { label: "Encerrada sem atingir", color: "error" },
};

function formatDate(value: string) {
  return new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC" }).format(new Date(`${value}T00:00:00.000Z`));
}

function MetaStatusTag({ status }: { status: MetaStatus }) {
  const item = STATUS_META[status];
  return <Tag color={item.color}>{item.label}</Tag>;
}

function MetaMobileCard({
  meta,
  deleting,
  onDelete,
}: {
  meta: MetaDashboardItem;
  deleting: boolean;
  onDelete: (id: string) => void;
}) {
  return (
    <Card size="small">
      <Flex justify="space-between" align="flex-start" gap={12}>
        <div style={{ minWidth: 0 }}>
          <Text strong style={{ display: "block" }}>{meta.titulo}</Text>
          <Text type="secondary" style={{ fontSize: 12 }}>
            {meta.periodo || `${formatDate(meta.inicio)} a ${formatDate(meta.fim)}`}
          </Text>
        </div>
        <MetaStatusTag status={meta.status} />
      </Flex>
      <Row gutter={[12, 8]} style={{ marginTop: 14 }}>
        <Col span={12}><Statistic title="Meta" value={money(meta.valorMeta)} styles={{ content: { fontSize: 16 } }} /></Col>
        <Col span={12}><Statistic title="Realizado" value={money(meta.realizado)} styles={{ content: { fontSize: 16 } }} /></Col>
      </Row>
      <Progress
        percent={Math.min(100, Math.round(meta.progressoPct))}
        strokeColor="var(--brand-red)"
        format={() => `${meta.progressoPct.toFixed(0)}%`}
      />
      <Flex justify="flex-end" style={{ marginTop: 8 }}>
        <DeleteButton
          onConfirm={() => onDelete(meta.id)}
          title={`Excluir ${meta.titulo}?`}
          description="A meta será removida do planejamento. As vendas não serão alteradas."
          loading={deleting}
        />
      </Flex>
    </Card>
  );
}

export function MetasDashboard() {
  const feedback = useFeedback();
  const screens = Grid.useBreakpoint();
  const [form] = Form.useForm<MetaForm>();
  const [data, setData] = useState<MetasDashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [error, setError] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const requestRef = useRef<AbortController | null>(null);

  const load = useCallback(async (metaId?: string, preserveContent = false) => {
    requestRef.current?.abort();
    const controller = new AbortController();
    requestRef.current = controller;
    if (preserveContent) setDetailLoading(true);
    else setLoading(true);
    setError("");
    try {
      const query = metaId ? `?metaId=${encodeURIComponent(metaId)}` : "";
      const response = await fetch(`/api/financeiro/metas${query}`, { signal: controller.signal });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error || "Não foi possível carregar as metas.");
      setData(payload);
    } catch (loadError) {
      if ((loadError as Error).name !== "AbortError") {
        setError((loadError as Error).message || "Não foi possível carregar as metas.");
      }
    } finally {
      if (requestRef.current === controller) {
        setLoading(false);
        setDetailLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    void load();
    return () => requestRef.current?.abort();
  }, [load]);

  async function createMeta(values: MetaForm) {
    const [inicio, fim] = values.intervalo;
    setSaving(true);
    try {
      const response = await fetch("/api/financeiro/metas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          titulo: values.titulo,
          periodo: values.periodo || "",
          valorMeta: values.valorMeta,
          inicio: inicio.format("YYYY-MM-DD"),
          fim: fim.format("YYYY-MM-DD"),
        }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error || "Não foi possível criar a meta.");
      feedback.success("Meta criada");
      setDialogOpen(false);
      form.resetFields();
      await load(payload.id);
    } catch (saveError) {
      feedback.error((saveError as Error).message || "Não foi possível criar a meta.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteMeta(id: string) {
    setDeletingId(id);
    try {
      const response = await fetch(`/api/financeiro/metas/${encodeURIComponent(id)}`, { method: "DELETE" });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.error || "Não foi possível excluir a meta.");
      feedback.success("Meta excluída");
      await load();
    } catch (deleteError) {
      feedback.error((deleteError as Error).message || "Não foi possível excluir a meta.");
    } finally {
      setDeletingId(null);
    }
  }

  const columns: Column<MetaDashboardItem>[] = [
    {
      title: "Meta",
      dataIndex: "titulo",
      render: (value: string, meta) => (
        <div>
          <Text strong style={{ display: "block" }}>{value}</Text>
          <Text type="secondary" style={{ fontSize: 12 }}>{meta.periodo || "Sem rótulo de período"}</Text>
        </div>
      ),
    },
    {
      title: "Situação",
      dataIndex: "status",
      width: 170,
      render: (status: MetaStatus) => <MetaStatusTag status={status} />,
    },
    {
      title: "Período",
      key: "periodo",
      width: 190,
      render: (_, meta) => `${formatDate(meta.inicio)} → ${formatDate(meta.fim)}`,
    },
    {
      title: "Meta",
      dataIndex: "valorMeta",
      align: "right",
      width: 140,
      render: (value: number) => <span className="tabular">{money(value)}</span>,
    },
    {
      title: "Realizado",
      dataIndex: "realizado",
      align: "right",
      width: 140,
      render: (value: number) => <span className="tabular">{money(value)}</span>,
    },
    {
      title: "Progresso",
      key: "progresso",
      width: 180,
      render: (_, meta) => (
        <Progress
          percent={Math.min(100, Math.round(meta.progressoPct))}
          size="small"
          strokeColor="var(--brand-red)"
          format={() => `${meta.progressoPct.toFixed(0)}%`}
        />
      ),
    },
    {
      title: "Ações",
      key: "acoes",
      align: "right",
      width: 100,
      render: (_, meta) => (
        <RowActions>
          <DeleteButton
            onConfirm={() => deleteMeta(meta.id)}
            title={`Excluir ${meta.titulo}?`}
            description="A meta será removida do planejamento. As vendas não serão alteradas."
            loading={deletingId === meta.id}
          />
        </RowActions>
      ),
    },
  ];

  const selected = data?.metaSelecionada ?? null;

  return (
    <ModuleFrame
      title="Metas de vendas"
      subtitle="Compare o planejado com as vendas realizadas e acompanhe o ritmo de cada período."
      actions={
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setDialogOpen(true)}>
          Nova meta
        </Button>
      }
    >
      <QuickLinks links={[{ href: "/financeiro/receber", label: "A receber" }, { href: "/financeiro/fluxo", label: "Fluxo" }, { href: "/vendas", label: "Vendas" }]} />

      {error ? (
        <Alert
          type="error"
          showIcon
          message="Não foi possível carregar o dashboard de metas"
          description={error}
          action={<Button onClick={() => void load()}>Tentar novamente</Button>}
          style={{ marginBottom: 20 }}
        />
      ) : null}

      {loading && !data ? (
        <Card><Skeleton active paragraph={{ rows: 10 }} /></Card>
      ) : data && data.metas.length === 0 ? (
        <Card>
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description="Nenhuma meta cadastrada. Crie a primeira meta para acompanhar o ritmo das vendas."
          >
            <Button type="primary" icon={<PlusOutlined />} onClick={() => setDialogOpen(true)}>Nova meta</Button>
          </Empty>
        </Card>
      ) : data ? (
        <>
          <KpiStrip
            items={[
              { label: "Metas cadastradas", value: data.resumo.quantidade },
              { label: "Total planejado", value: money(data.resumo.totalPlanejado) },
              { label: "Total realizado", value: money(data.resumo.totalRealizado) },
              { label: "Metas atingidas", value: `${data.resumo.atingidas} de ${data.resumo.quantidade}`, tone: data.resumo.atingidas > 0 ? "ok" : undefined },
            ]}
          />

          <MetasOverviewCharts metas={data.metas} situacoes={data.situacoes} />

          {selected ? (
            <Space orientation="vertical" size={16} style={{ width: "100%", marginBottom: 20 }}>
              <Card
                title="Meta em análise"
                extra={
                  <Select
                    aria-label="Meta em análise"
                    value={selected.id}
                    style={{ width: screens.xs ? 190 : 280, maxWidth: "100%" }}
                    loading={detailLoading}
                    onChange={(id) => void load(id, true)}
                    options={data.metas.map((meta) => ({ value: meta.id, label: meta.titulo }))}
                  />
                }
              >
                <Flex justify="space-between" align="flex-start" gap={16} wrap>
                  <div>
                    <MetaStatusTag status={selected.status} />
                    <Title level={3} style={{ marginTop: 8, marginBottom: 4 }}>{selected.titulo}</Title>
                    <Text type="secondary">
                      {selected.periodo ? `${selected.periodo} · ` : ""}{formatDate(selected.inicio)} a {formatDate(selected.fim)}
                    </Text>
                  </div>
                  <div style={{ textAlign: screens.xs ? "left" : "right" }}>
                    <Text type="secondary" style={{ display: "block" }}>Realizado</Text>
                    <Title level={2} className="tabular" style={{ margin: 0 }}>{money(selected.realizado)}</Title>
                    <Text type="secondary">de {money(selected.valorMeta)}</Text>
                  </div>
                </Flex>
                <Progress
                  percent={Math.min(100, Math.round(selected.progressoPct))}
                  strokeColor="var(--brand-red)"
                  railColor="var(--border)"
                  format={() => `${selected.progressoPct.toFixed(0)}%`}
                  style={{ marginTop: 20 }}
                />
                <Row gutter={[16, 16]} style={{ marginTop: 12 }}>
                  <Col xs={12} lg={6}><Statistic title="Falta atingir" value={money(selected.restante)} /></Col>
                  <Col xs={12} lg={6}><Statistic title="Dias restantes" value={selected.diasRestantes} /></Col>
                  <Col xs={12} lg={6}><Statistic title="Ritmo necessário/dia" value={selected.diasRestantes > 0 ? money(selected.ritmoNecessario) : "—"} /></Col>
                  <Col xs={12} lg={6}><Statistic title="Projeção final" value={selected.projecaoFinal == null ? "—" : money(selected.projecaoFinal)} /></Col>
                </Row>
              </Card>
              <MetaEvolutionChart data={data.evolucao} loading={detailLoading} />
            </Space>
          ) : null}

          <Card title="Metas cadastradas">
            {screens.md ? (
              <DataTable<MetaDashboardItem> rows={data.metas} columns={columns} scrollX={1100} />
            ) : (
              <Space orientation="vertical" size={12} style={{ width: "100%" }}>
                {data.metas.map((meta) => (
                  <MetaMobileCard key={meta.id} meta={meta} deleting={deletingId === meta.id} onDelete={deleteMeta} />
                ))}
              </Space>
            )}
          </Card>
        </>
      ) : null}

      <CrudDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        title="Nova meta de vendas"
        description="O realizado será calculado pelas vendas registradas dentro do período."
      >
        <Form<MetaForm> form={form} layout="vertical" initialValues={{ valorMeta: 0 }} onFinish={createMeta}>
          <Form.Item name="titulo" label="Título" rules={[{ required: true, message: "Informe um título para a meta." }, { max: 200 }]}>
            <Input placeholder="Meta mensal de vendas" maxLength={200} />
          </Form.Item>
          <Form.Item name="periodo" label="Período (rótulo)" rules={[{ max: 80 }]}>
            <Input placeholder="Novembro/2026" maxLength={80} />
          </Form.Item>
          <Form.Item name="valorMeta" label="Valor da meta (R$)" rules={[{ required: true, message: "Informe o valor da meta." }, { type: "number", min: 0.01 }]}>
            <InputNumber min={0.01} max={1_000_000_000_000} step={0.01} decimalSeparator="," style={{ width: "100%" }} />
          </Form.Item>
          <Form.Item name="intervalo" label="Início e fim" rules={[{ required: true, message: "Informe o período da meta." }]}>
            <DatePicker.RangePicker format="DD/MM/YYYY" style={{ width: "100%" }} />
          </Form.Item>
          <Button type="primary" htmlType="submit" loading={saving} disabled={saving}>Salvar meta</Button>
        </Form>
      </CrudDialog>
    </ModuleFrame>
  );
}
