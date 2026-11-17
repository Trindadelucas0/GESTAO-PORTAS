"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Button,
  Col,
  DatePicker,
  Flex,
  Form,
  Input,
  InputNumber,
  Row,
  Select,
  Space,
  Tabs,
  Typography,
} from "antd";
import { PlusOutlined } from "@ant-design/icons";
import type { Dayjs } from "dayjs";
import {
  ModuleFrame,
  FormCard,
  DataTable,
  StatusPill,
  KpiStrip,
  QuickLinks,
  type Column,
} from "@/components/ModuleFrame";
import { CrudDialog, DeleteButton, EditButton, RowActions } from "@/components/patterns/CrudDialog";
import { useFeedback } from "@/lib/feedback";
import { money } from "@/lib/utils";
import rh from "@/data/seeds/rh-seed.json";

const { Text } = Typography;

type Func = { id: string; nome: string; cargo: string; salario: number; status: string };
type Falta = { id: string; tipo: string; data: string; funcionarioId: string; horas: number };
type Ferias = { id: string; funcionarioId: string; inicio: string; fim: string; status: string };
type FolhaItem = { nome: string; liquido: number; inss: number; irrf: number };
type Folha = {
  id: string;
  competencia: string;
  tipo: string;
  status: string;
  itens: FolhaItem[];
};
type Evento = { id: string; data: string; titulo: string; tipo: string };

const FOLHA_COLS: Column<FolhaItem & { key: number }>[] = [
  { title: "Funcionário", dataIndex: "nome" },
  {
    title: "INSS",
    dataIndex: "inss",
    align: "right",
    width: 120,
    render: (v: number) => <span className="tabular">{money(v)}</span>,
  },
  {
    title: "IRRF",
    dataIndex: "irrf",
    align: "right",
    width: 120,
    render: (v: number) => <span className="tabular">{money(v)}</span>,
  },
  {
    title: "Líquido",
    dataIndex: "liquido",
    align: "right",
    width: 140,
    render: (v: number) => (
      <Text strong className="tabular">
        {money(v)}
      </Text>
    ),
  },
];

export default function RhPage() {
  const feedback = useFeedback();
  const [funcForm] = Form.useForm();
  const [folhaForm] = Form.useForm();
  const [faltaForm] = Form.useForm();
  const [feriasForm] = Form.useForm();
  const [calForm] = Form.useForm();

  const [funcs, setFuncs] = useState<Func[]>([]);
  const [faltas, setFaltas] = useState<Falta[]>([]);
  const [ferias, setFerias] = useState<Ferias[]>([]);
  const [folhas, setFolhas] = useState<Folha[]>([]);
  const [calendario, setCalendario] = useState<Evento[]>([]);
  const [loading, setLoading] = useState(true);

  const [funcOpen, setFuncOpen] = useState(false);
  const [editingFunc, setEditingFunc] = useState<Func | null>(null);
  const [folhaOpen, setFolhaOpen] = useState(false);
  const [faltaOpen, setFaltaOpen] = useState(false);
  const [feriasOpen, setFeriasOpen] = useState(false);
  const [calOpen, setCalOpen] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch("/api/rh");
    const data = await res.json();
    setFuncs(data.funcionarios || []);
    setFaltas(data.faltas || []);
    setFerias(data.ferias || []);
    setFolhas(data.folhas || []);
    setCalendario(data.calendario || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const post = useCallback(async (body: Record<string, unknown>) => {
    const res = await fetch("/api/rh", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error("fail");
    return res.json();
  }, []);

  const nomeFunc = (id: string) => funcs.find((x) => x.id === id)?.nome || "—";
  const funcOptions = funcs.map((f) => ({ value: f.id, label: f.nome }));

  const funcColumns: Column<Func>[] = [
    { title: "Nome", dataIndex: "nome", render: (v: string) => <Text strong>{v}</Text> },
    { title: "Cargo", dataIndex: "cargo" },
    {
      title: "Salário",
      dataIndex: "salario",
      align: "right",
      width: 140,
      render: (v: number) => <span className="tabular">{money(v)}</span>,
    },
    {
      title: "Status",
      dataIndex: "status",
      width: 120,
      render: (v: string) => <StatusPill>{v}</StatusPill>,
    },
    {
      title: "Ações",
      key: "acoes",
      align: "right",
      width: 180,
      render: (_, f) => (
        <RowActions>
          <EditButton
            onClick={() => {
              setEditingFunc(f);
              funcForm.setFieldsValue(f);
              setFuncOpen(true);
            }}
          />
          <DeleteButton
            title="Excluir funcionário?"
            onConfirm={async () => {
              await post({ action: "delete_funcionario", id: f.id });
              feedback.success("Excluído");
              await load();
            }}
          />
        </RowActions>
      ),
    },
  ];

  const faltaColumns: Column<Falta>[] = [
    { title: "Funcionário", key: "func", render: (_, f) => nomeFunc(f.funcionarioId) },
    { title: "Tipo", dataIndex: "tipo", width: 160 },
    {
      title: "Data",
      dataIndex: "data",
      width: 130,
      render: (d: string) => new Date(d).toLocaleDateString("pt-BR"),
    },
    { title: "Horas", dataIndex: "horas", align: "right", width: 100 },
    {
      title: "Ações",
      key: "acoes",
      align: "right",
      width: 130,
      render: (_, f) => (
        <DeleteButton
          title="Excluir falta?"
          onConfirm={async () => {
            await post({ action: "delete_falta", id: f.id });
            feedback.success("Excluído");
            await load();
          }}
        />
      ),
    },
  ];

  const feriasColumns: Column<Ferias>[] = [
    { title: "Funcionário", key: "func", render: (_, f) => nomeFunc(f.funcionarioId) },
    {
      title: "Período",
      key: "periodo",
      width: 220,
      render: (_, f) => `${f.inicio.slice(0, 10)} → ${f.fim.slice(0, 10)}`,
    },
    {
      title: "Status",
      dataIndex: "status",
      width: 130,
      render: (v: string) => <StatusPill>{v}</StatusPill>,
    },
    {
      title: "Ações",
      key: "acoes",
      align: "right",
      width: 140,
      render: (_, f) =>
        f.status === "solicitada" ? (
          <Button
            size="small"
            type="primary"
            onClick={async () => {
              await post({ action: "ferias_status", id: f.id, status: "aprovada" });
              feedback.success("Férias aprovadas");
              await load();
            }}
          >
            Aprovar
          </Button>
        ) : null,
    },
  ];

  const calColumns: Column<Evento>[] = [
    { title: "Data", dataIndex: "data", width: 130, render: (d: string) => d.slice(0, 10) },
    { title: "Título", dataIndex: "titulo", render: (v: string) => <Text strong>{v}</Text> },
    { title: "Tipo", dataIndex: "tipo", width: 140 },
    {
      title: "Ações",
      key: "acoes",
      align: "right",
      width: 130,
      render: (_, e) => (
        <DeleteButton
          title="Excluir evento?"
          onConfirm={async () => {
            await post({ action: "delete_calendario", id: e.id });
            feedback.success("Excluído");
            await load();
          }}
        />
      ),
    },
  ];

  return (
    <ModuleFrame title="RH" subtitle="Funcionários, folha, faltas, férias e calendário.">
      <QuickLinks
        links={[
          { href: "/usuarios", label: "Usuários" },
          { href: "/financeiro/pagar", label: "A pagar" },
          { href: "/configuracoes", label: "Configurações" },
        ]}
      />
      <KpiStrip
        items={[
          { label: "Funcionários", value: funcs.length },
          { label: "Ativos", value: funcs.filter((f) => f.status === "ativo").length, tone: "ok" },
          { label: "Folhas", value: folhas.length },
          { label: "Férias", value: ferias.length },
        ]}
      />

      <Tabs
        defaultActiveKey="funcionarios"
        items={[
          {
            key: "funcionarios",
            label: "Funcionários",
            children: (
              <>
                <Flex justify="flex-end" style={{ marginBottom: 12 }}>
                  <Button
                    type="primary"
                    icon={<PlusOutlined />}
                    onClick={() => {
                      setEditingFunc(null);
                      funcForm.resetFields();
                      setFuncOpen(true);
                    }}
                  >
                    Novo funcionário
                  </Button>
                </Flex>
                <DataTable<Func>
                  rows={funcs}
                  columns={funcColumns}
                  loading={loading}
                  empty="Nenhum funcionário. Clique em Novo funcionário."
                />
              </>
            ),
          },
          {
            key: "folha",
            label: "Folha",
            children: (
              <>
                <Flex justify="flex-end" style={{ marginBottom: 12 }}>
                  <Button type="primary" icon={<PlusOutlined />} onClick={() => setFolhaOpen(true)}>
                    Gerar folha
                  </Button>
                </Flex>
                {folhas.length === 0 ? (
                  <DataTable rows={[]} columns={FOLHA_COLS} empty="Nenhuma folha. Clique em Gerar folha." />
                ) : (
                  <Space orientation="vertical" size={16} style={{ width: "100%" }}>
                    {folhas.map((f) => (
                      <FormCard
                        key={f.id}
                        title={`${f.competencia} · ${f.tipo}`}
                        extra={
                          <Space>
                            <StatusPill>{f.status}</StatusPill>
                            {f.status === "aberta" ? (
                              <Button
                                size="small"
                                onClick={async () => {
                                  await post({ action: "folha_fechar", id: f.id });
                                  feedback.success("Folha fechada");
                                  await load();
                                }}
                              >
                                Fechar folha
                              </Button>
                            ) : null}
                          </Space>
                        }
                      >
                        <DataTable
                          rows={(f.itens || []).map((i, idx) => ({ ...i, key: idx }))}
                          columns={FOLHA_COLS}
                          rowKey="key"
                          size="small"
                          scrollX={520}
                          empty="Folha sem itens."
                        />
                      </FormCard>
                    ))}
                  </Space>
                )}
              </>
            ),
          },
          {
            key: "faltas",
            label: "Faltas",
            children: (
              <>
                <Flex justify="flex-end" style={{ marginBottom: 12 }}>
                  <Button
                    type="primary"
                    icon={<PlusOutlined />}
                    onClick={() => setFaltaOpen(true)}
                    disabled={funcs.length === 0}
                  >
                    Lançar falta
                  </Button>
                </Flex>
                <DataTable<Falta>
                  rows={faltas}
                  columns={faltaColumns}
                  loading={loading}
                  empty="Nenhuma falta lançada."
                />
              </>
            ),
          },
          {
            key: "ferias",
            label: "Férias",
            children: (
              <>
                <Flex justify="flex-end" style={{ marginBottom: 12 }}>
                  <Button
                    type="primary"
                    icon={<PlusOutlined />}
                    onClick={() => setFeriasOpen(true)}
                    disabled={funcs.length === 0}
                  >
                    Solicitar férias
                  </Button>
                </Flex>
                <DataTable<Ferias>
                  rows={ferias}
                  columns={feriasColumns}
                  loading={loading}
                  empty="Nenhuma solicitação de férias."
                />
              </>
            ),
          },
          {
            key: "calendario",
            label: "Calendário",
            children: (
              <>
                <Flex justify="flex-end" style={{ marginBottom: 12 }}>
                  <Button type="primary" icon={<PlusOutlined />} onClick={() => setCalOpen(true)}>
                    Novo evento
                  </Button>
                </Flex>
                <DataTable<Evento>
                  rows={calendario}
                  columns={calColumns}
                  loading={loading}
                  empty="Calendário vazio. Clique em Novo evento."
                />
              </>
            ),
          },
        ]}
      />

      <CrudDialog
        open={funcOpen}
        onOpenChange={(v) => {
          if (!v) {
            setFuncOpen(false);
            setEditingFunc(null);
          } else setFuncOpen(true);
        }}
        title={editingFunc ? "Editar funcionário" : "Novo funcionário"}
        wide
      >
        <Form
          form={funcForm}
          layout="vertical"
          initialValues={{ status: "ativo", salario: 0 }}
          onFinish={async (values) => {
            try {
              await post({
                action: "funcionario",
                id: editingFunc?.id,
                nome: values.nome,
                cargo: values.cargo,
                salario: Number(values.salario || 0),
                status: values.status || "ativo",
              });
              feedback.success(editingFunc ? "Atualizado" : "Funcionário salvo");
              setFuncOpen(false);
              setEditingFunc(null);
              funcForm.resetFields();
              await load();
            } catch {
              feedback.error("Erro ao salvar");
            }
          }}
        >
          <Row gutter={16}>
            <Col xs={24} md={12}>
              <Form.Item name="nome" label="Nome completo" rules={[{ required: true }]}>
                <Input />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item name="cargo" label="Cargo">
                <Input placeholder="Soldador, montador…" />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item name="salario" label="Salário base (R$)">
                <InputNumber min={0} step={0.01} decimalSeparator="," style={{ width: "100%" }} />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item name="status" label="Status">
                <Select
                  options={[
                    { value: "ativo", label: "Ativo" },
                    { value: "inativo", label: "Inativo" },
                  ]}
                />
              </Form.Item>
            </Col>
          </Row>
          <Button type="primary" htmlType="submit">
            {editingFunc ? "Salvar alterações" : "Salvar"}
          </Button>
        </Form>
      </CrudDialog>

      <CrudDialog open={folhaOpen} onOpenChange={setFolhaOpen} title="Gerar folha">
        <Text type="secondary" style={{ display: "block", marginBottom: 12 }}>
          {rh.folha.avisoTabelas}
        </Text>
        <Form
          form={folhaForm}
          layout="vertical"
          initialValues={{ tipo: rh.folha.tipos[0] }}
          onFinish={async (values) => {
            try {
              await post({
                action: "folha",
                competencia: values.competencia,
                tipo: values.tipo,
              });
              feedback.success("Folha gerada");
              setFolhaOpen(false);
              folhaForm.resetFields();
              await load();
            } catch {
              feedback.error("Informe a competência (AAAA-MM)");
            }
          }}
        >
          <Form.Item name="competencia" label="Competência" rules={[{ required: true }]}>
            <Input placeholder="2026-07" />
          </Form.Item>
          <Form.Item name="tipo" label="Tipo">
            <Select options={rh.folha.tipos.map((t) => ({ value: t, label: t }))} />
          </Form.Item>
          <Button type="primary" htmlType="submit">
            Gerar
          </Button>
        </Form>
      </CrudDialog>

      <CrudDialog open={faltaOpen} onOpenChange={setFaltaOpen} title="Lançar falta" wide>
        <Form
          form={faltaForm}
          layout="vertical"
          initialValues={{ tipo: rh.faltas.tipos[0], horas: 0 }}
          onFinish={async (values) => {
            await post({
              action: "falta",
              funcionarioId: values.funcionarioId,
              tipo: values.tipo,
              data: (values.data as Dayjs).format("YYYY-MM-DD"),
              horas: Number(values.horas || 0),
              descricao: values.descricao,
            });
            feedback.success("Falta lançada");
            setFaltaOpen(false);
            faltaForm.resetFields();
            await load();
          }}
        >
          <Row gutter={16}>
            <Col xs={24} md={12}>
              <Form.Item name="funcionarioId" label="Funcionário" rules={[{ required: true }]}>
                <Select showSearch optionFilterProp="label" options={funcOptions} placeholder="Selecione" />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item name="data" label="Data" rules={[{ required: true }]}>
                <DatePicker format="DD/MM/YYYY" style={{ width: "100%" }} />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item name="tipo" label="Tipo">
                <Select options={rh.faltas.tipos.map((t) => ({ value: t, label: t }))} />
              </Form.Item>
            </Col>
            <Col xs={12} md={6}>
              <Form.Item name="horas" label="Horas">
                <InputNumber min={0} step={0.5} decimalSeparator="," style={{ width: "100%" }} />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item name="descricao" label="Descrição">
                <Input placeholder="Observação" />
              </Form.Item>
            </Col>
          </Row>
          <Button type="primary" htmlType="submit">
            Lançar
          </Button>
        </Form>
      </CrudDialog>

      <CrudDialog open={feriasOpen} onOpenChange={setFeriasOpen} title="Solicitar férias" wide>
        <Form
          form={feriasForm}
          layout="vertical"
          onFinish={async (values) => {
            const [inicio, fim] = values.periodo as [Dayjs, Dayjs];
            await post({
              action: "ferias",
              funcionarioId: values.funcionarioId,
              inicio: inicio.format("YYYY-MM-DD"),
              fim: fim.format("YYYY-MM-DD"),
              observacao: values.observacao,
            });
            feedback.success("Férias registradas");
            setFeriasOpen(false);
            feriasForm.resetFields();
            await load();
          }}
        >
          <Row gutter={16}>
            <Col xs={24} md={12}>
              <Form.Item name="funcionarioId" label="Funcionário" rules={[{ required: true }]}>
                <Select showSearch optionFilterProp="label" options={funcOptions} placeholder="Selecione" />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item name="periodo" label="Período" rules={[{ required: true }]}>
                <DatePicker.RangePicker format="DD/MM/YYYY" style={{ width: "100%" }} />
              </Form.Item>
            </Col>
            <Col xs={24}>
              <Form.Item name="observacao" label="Observação">
                <Input />
              </Form.Item>
            </Col>
          </Row>
          <Button type="primary" htmlType="submit">
            Salvar
          </Button>
        </Form>
      </CrudDialog>

      <CrudDialog open={calOpen} onOpenChange={setCalOpen} title="Novo evento" wide>
        <Form
          form={calForm}
          layout="vertical"
          initialValues={{ tipo: "evento" }}
          onFinish={async (values) => {
            await post({
              action: "calendario",
              data: (values.data as Dayjs).format("YYYY-MM-DD"),
              titulo: values.titulo,
              tipo: values.tipo,
              observacao: values.observacao,
            });
            feedback.success("Evento criado");
            setCalOpen(false);
            calForm.resetFields();
            await load();
          }}
        >
          <Row gutter={16}>
            <Col xs={24} md={12}>
              <Form.Item name="data" label="Data" rules={[{ required: true }]}>
                <DatePicker format="DD/MM/YYYY" style={{ width: "100%" }} />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item name="titulo" label="Título" rules={[{ required: true }]}>
                <Input placeholder="Feriado / reunião" />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item name="tipo" label="Tipo">
                <Input />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item name="observacao" label="Observação">
                <Input />
              </Form.Item>
            </Col>
          </Row>
          <Button type="primary" htmlType="submit">
            Salvar
          </Button>
        </Form>
      </CrudDialog>
    </ModuleFrame>
  );
}
