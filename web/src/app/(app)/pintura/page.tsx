"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Badge,
  Button,
  Card,
  Col,
  DatePicker,
  Empty,
  Flex,
  Input,
  InputNumber,
  Row,
  Select,
  Space,
  Tabs,
  Typography,
  Calendar,
} from "antd";
import { PlusOutlined } from "@ant-design/icons";
import dayjs, { type Dayjs } from "dayjs";
import {
  ModuleFrame,
  DataTable,
  StatusPill,
  KpiStrip,
  QuickLinks,
  type Column,
} from "@/components/ModuleFrame";
import { Field } from "@/components/patterns";
import {
  CrudDialog,
  DeleteButton,
  EditButton,
  ListToolbar,
  RowActions,
} from "@/components/patterns/CrudDialog";
import { useFeedback } from "@/lib/feedback";
import { money } from "@/lib/utils";

const { Text, Title } = Typography;

type OrcDados = {
  vendedor?: string;
  whatsapp?: string;
  fornecedor?: string;
  unidade?: string;
  observacao?: string;
};

type ClienteOpt = {
  id: string;
  nome: string;
  telefone: string;
  email: string;
  cidade: string;
};

type Orc = {
  id: string;
  numero: string;
  clienteId?: string | null;
  clienteNome: string;
  cor: string;
  ral: string;
  area: number;
  unitario: number;
  total: number;
  dados?: OrcDados | null;
};

type Job = {
  id: string;
  data: string;
  clienteId?: string | null;
  clienteNome: string;
  cor: string;
  ral: string;
  status: string;
  observacao: string;
};

const STATUS_FLOW: Record<string, string | null> = {
  agendado: "em_pintura",
  em_pintura: "concluido",
  concluido: null,
  cancelado: null,
};

const STATUS_LABEL: Record<string, string> = {
  agendado: "Agendado",
  em_pintura: "Em pintura",
  concluido: "Concluído",
  cancelado: "Cancelado",
};

function isoDate(d: Date) {
  return dayjs(d).format("YYYY-MM-DD");
}

function ClienteSelect({
  clientes,
  value,
  onChange,
}: {
  clientes: ClienteOpt[];
  value: string;
  onChange: (id: string, cliente: ClienteOpt | null) => void;
}) {
  return (
    <>
      <Select
        showSearch
        optionFilterProp="label"
        placeholder="Selecione o cliente cadastrado…"
        value={value || undefined}
        onChange={(id) => onChange(id, clientes.find((x) => x.id === id) || null)}
        style={{ width: "100%" }}
        options={clientes.map((c) => ({
          value: c.id,
          label: `${c.nome}${c.cidade ? ` · ${c.cidade}` : ""}${c.telefone ? ` · ${c.telefone}` : ""}`,
        }))}
      />
      <Text type="secondary" style={{ fontSize: 12, display: "block", marginTop: 4 }}>
        Cliente vem do cadastro. <Link href="/cadastros/clientes">Cadastrar novo cliente</Link>
      </Text>
    </>
  );
}

export default function PinturaPage() {
  const feedback = useFeedback();
  const [orcamentos, setOrcamentos] = useState<Orc[]>([]);
  const [agenda, setAgenda] = useState<Job[]>([]);
  const [clientes, setClientes] = useState<ClienteOpt[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDay, setSelectedDay] = useState<string | null>(null);

  const [agendaOpen, setAgendaOpen] = useState(false);
  const [editingJob, setEditingJob] = useState<Job | null>(null);
  const [agendaClienteId, setAgendaClienteId] = useState("");
  const [jobForm, setJobForm] = useState({
    data: isoDate(new Date()),
    status: "agendado",
    cor: "",
    ral: "",
    observacao: "",
  });

  const [orcOpen, setOrcOpen] = useState(false);
  const [editingOrc, setEditingOrc] = useState<Orc | null>(null);
  const [orcSearch, setOrcSearch] = useState("");
  const [orcClienteId, setOrcClienteId] = useState("");
  const [orcForm, setOrcForm] = useState({
    numero: "",
    vendedor: "",
    whatsapp: "",
    fornecedor: "",
    unidade: "m²",
    cor: "",
    ral: "",
    area: 0,
    unitario: 0,
    total: null as number | null,
    observacao: "",
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/pintura");
      const data = await res.json();
      setOrcamentos(data.orcamentos || []);
      setAgenda(data.agenda || []);
      setClientes(data.clientes || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const jobsByDay = useMemo(() => {
    const map = new Map<string, Job[]>();
    for (const j of agenda) {
      const key = j.data.slice(0, 10);
      const arr = map.get(key) || [];
      arr.push(j);
      map.set(key, arr);
    }
    return map;
  }, [agenda]);

  const dayJobs = selectedDay ? jobsByDay.get(selectedDay) || [] : [];

  const filteredOrcs = useMemo(() => {
    const q = orcSearch.trim().toLowerCase();
    if (!q) return orcamentos;
    return orcamentos.filter(
      (o) =>
        o.clienteNome.toLowerCase().includes(q) ||
        o.numero.toLowerCase().includes(q) ||
        o.cor.toLowerCase().includes(q) ||
        o.ral.toLowerCase().includes(q)
    );
  }, [orcamentos, orcSearch]);

  const post = useCallback(async (body: Record<string, unknown>) => {
    const res = await fetch("/api/pintura", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || "Falha na API");
    }
    return res.json();
  }, []);

  function ensureClientes() {
    if (clientes.length > 0) return true;
    feedback.error("Cadastre um cliente antes de agendar ou orçar pintura");
    return false;
  }

  function openNewAgenda(day?: string) {
    if (!ensureClientes()) return;
    setEditingJob(null);
    setAgendaClienteId("");
    if (day) setSelectedDay(day);
    setJobForm({
      data: day || selectedDay || isoDate(new Date()),
      status: "agendado",
      cor: "",
      ral: "",
      observacao: "",
    });
    setAgendaOpen(true);
  }

  function openEditAgenda(job: Job) {
    if (!ensureClientes()) return;
    setEditingJob(job);
    const byId = job.clienteId || "";
    const byName = !byId ? clientes.find((c) => c.nome === job.clienteNome)?.id || "" : "";
    setAgendaClienteId(byId || byName);
    setJobForm({
      data: job.data.slice(0, 10),
      status: job.status,
      cor: job.cor || "",
      ral: job.ral || "",
      observacao: job.observacao || "",
    });
    setAgendaOpen(true);
  }

  function openNewOrc() {
    if (!ensureClientes()) return;
    setEditingOrc(null);
    setOrcClienteId("");
    setOrcForm({
      numero: "",
      vendedor: "",
      whatsapp: "",
      fornecedor: "",
      unidade: "m²",
      cor: "",
      ral: "",
      area: 0,
      unitario: 0,
      total: null,
      observacao: "",
    });
    setOrcOpen(true);
  }

  function openEditOrc(o: Orc) {
    if (!ensureClientes()) return;
    setEditingOrc(o);
    const byId = o.clienteId || "";
    const byName = !byId ? clientes.find((c) => c.nome === o.clienteNome)?.id || "" : "";
    const clienteId = byId || byName;
    setOrcClienteId(clienteId);
    const c = clientes.find((x) => x.id === clienteId);
    const d = (o.dados as OrcDados) || {};
    setOrcForm({
      numero: o.numero || "",
      vendedor: d.vendedor || "",
      whatsapp: d.whatsapp || c?.telefone || "",
      fornecedor: d.fornecedor || "",
      unidade: d.unidade || "m²",
      cor: o.cor || "",
      ral: o.ral || "",
      area: o.area ?? 0,
      unitario: o.unitario ?? 0,
      total: o.total ?? null,
      observacao: d.observacao || "",
    });
    setOrcOpen(true);
  }

  async function salvarAgenda() {
    try {
      await post({
        action: editingJob ? "update_agenda" : "agenda",
        id: editingJob?.id,
        data: jobForm.data,
        clienteId: agendaClienteId,
        cor: jobForm.cor,
        ral: jobForm.ral,
        observacao: jobForm.observacao,
        status: jobForm.status,
      });
      feedback.success(editingJob ? "Agendamento atualizado" : "Agendado");
      setAgendaOpen(false);
      setEditingJob(null);
      setAgendaClienteId("");
      setSelectedDay(jobForm.data);
      await load();
    } catch (err) {
      feedback.error(err instanceof Error ? err.message : "Não foi possível salvar");
    }
  }

  async function salvarOrc() {
    try {
      await post({
        action: editingOrc ? "update_orcamento" : "orcamento",
        id: editingOrc?.id,
        numero: orcForm.numero,
        clienteId: orcClienteId,
        vendedor: orcForm.vendedor,
        whatsapp: orcForm.whatsapp,
        fornecedor: orcForm.fornecedor,
        cor: orcForm.cor,
        ral: orcForm.ral,
        unidade: orcForm.unidade,
        observacao: orcForm.observacao,
        area: orcForm.area,
        unitario: orcForm.unitario,
        total: orcForm.total ?? undefined,
      });
      feedback.success(editingOrc ? "Orçamento atualizado" : "Orçamento salvo");
      setOrcOpen(false);
      setEditingOrc(null);
      setOrcClienteId("");
      await load();
    } catch (err) {
      feedback.error(err instanceof Error ? err.message : "Não foi possível salvar");
    }
  }

  const jobColumns: Column<Job>[] = [
    { title: "Cliente", dataIndex: "clienteNome", render: (v: string) => <Text strong>{v}</Text> },
    {
      title: "Cor / RAL",
      key: "cor",
      width: 180,
      render: (_, j) => `${j.cor} ${j.ral}`.trim() || "—",
    },
    {
      title: "Status",
      dataIndex: "status",
      width: 130,
      render: (s: string) => <StatusPill>{STATUS_LABEL[s] || s}</StatusPill>,
    },
    {
      title: "Obs",
      dataIndex: "observacao",
      render: (v: string) => <Text type="secondary">{v || "—"}</Text>,
    },
    {
      title: "Ações",
      key: "acoes",
      align: "right",
      width: 300,
      render: (_, j) => {
        const next = STATUS_FLOW[j.status];
        return (
          <RowActions>
            {next ? (
              <Button
                size="small"
                type="primary"
                onClick={async () => {
                  await post({ action: "agenda_status", id: j.id, status: next });
                  feedback.success(`Status: ${STATUS_LABEL[next]}`);
                  await load();
                }}
              >
                {next === "em_pintura" ? "Iniciar" : "Concluir"}
              </Button>
            ) : null}
            {j.status !== "cancelado" && j.status !== "concluido" ? (
              <Button
                size="small"
                onClick={async () => {
                  await post({ action: "agenda_status", id: j.id, status: "cancelado" });
                  feedback.success("Cancelado");
                  await load();
                }}
              >
                Cancelar
              </Button>
            ) : null}
            <EditButton onClick={() => openEditAgenda(j)} />
            <DeleteButton
              title="Excluir agendamento?"
              onConfirm={async () => {
                await post({ action: "delete_agenda", id: j.id });
                feedback.success("Excluído");
                await load();
              }}
            />
          </RowActions>
        );
      },
    },
  ];

  const orcColumns: Column<Orc>[] = [
    { title: "Nº", dataIndex: "numero", width: 110 },
    { title: "Cliente", dataIndex: "clienteNome", render: (v: string) => <Text strong>{v}</Text> },
    { title: "Cor", key: "cor", width: 160, render: (_, o) => `${o.cor} ${o.ral}`.trim() || "—" },
    {
      title: "Área",
      key: "area",
      align: "right",
      width: 120,
      render: (_, o) => (
        <span className="tabular">
          {o.area} {(o.dados as OrcDados)?.unidade || "m²"}
        </span>
      ),
    },
    {
      title: "Unit.",
      dataIndex: "unitario",
      align: "right",
      width: 120,
      render: (v: number) => <span className="tabular">{money(v)}</span>,
    },
    {
      title: "Total",
      dataIndex: "total",
      align: "right",
      width: 140,
      sorter: (a, b) => a.total - b.total,
      render: (v: number) => (
        <Text strong className="tabular">
          {money(v)}
        </Text>
      ),
    },
    {
      title: "Ações",
      key: "acoes",
      align: "right",
      width: 180,
      render: (_, o) => (
        <RowActions>
          <EditButton onClick={() => openEditOrc(o)} />
          <DeleteButton
            title="Excluir orçamento?"
            onConfirm={async () => {
              await post({ action: "delete_orcamento", id: o.id });
              feedback.success("Excluído");
              await load();
            }}
          />
        </RowActions>
      ),
    },
  ];

  const agendaTab = (
    <>
      {clientes.length === 0 ? (
        <Card style={{ marginBottom: 16 }}>
          <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Cadastre clientes para agendar pintura.">
            <Link href="/cadastros/clientes">
              <Button type="primary">Ir para clientes</Button>
            </Link>
          </Empty>
        </Card>
      ) : null}

      <Card styles={{ body: { padding: 8 } }} style={{ marginBottom: 16 }}>
        <Calendar
          fullscreen={false}
          value={selectedDay ? dayjs(selectedDay) : dayjs()}
          onSelect={(d) => setSelectedDay(d.format("YYYY-MM-DD"))}
          cellRender={(current: Dayjs) => {
            const jobs = jobsByDay.get(current.format("YYYY-MM-DD")) || [];
            if (jobs.length === 0) return null;
            return <Badge count={jobs.length} color="var(--brand-red)" />;
          }}
        />
      </Card>

      <Flex align="center" justify="space-between" gap={8} style={{ marginBottom: 12 }}>
        <Title level={5} style={{ margin: 0 }}>
          {selectedDay
            ? `Jobs em ${selectedDay.split("-").reverse().join("/")}`
            : "Selecione um dia no calendário"}
        </Title>
        {selectedDay ? (
          <Button type="primary" size="small" icon={<PlusOutlined />} onClick={() => openNewAgenda(selectedDay)}>
            Agendar neste dia
          </Button>
        ) : null}
      </Flex>

      <DataTable<Job>
        rows={dayJobs}
        columns={jobColumns}
        loading={loading}
        scrollX={900}
        empty={
          !selectedDay
            ? "Clique em um dia para ver e gerenciar os jobs."
            : "Nenhum job neste dia. Clique em Agendar neste dia."
        }
      />
    </>
  );

  const orcTab = (
    <>
      <ListToolbar
        search={orcSearch}
        onSearchChange={setOrcSearch}
        searchPlaceholder="Buscar orçamento…"
        actions={
          <Button type="primary" icon={<PlusOutlined />} onClick={openNewOrc}>
            Novo orçamento
          </Button>
        }
      />
      <DataTable<Orc>
        rows={filteredOrcs}
        columns={orcColumns}
        loading={loading}
        scrollX={980}
        empty={
          orcamentos.length === 0 ? "Nenhum orçamento. Clique em Novo orçamento." : "Nenhum resultado."
        }
      />
    </>
  );

  return (
    <ModuleFrame
      title="Pintura eletrostática"
      subtitle="Agenda mensal de cores e orçamentos por m²."
      actions={
        <>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => openNewAgenda(selectedDay || undefined)}>
            Agendar
          </Button>
          <Button onClick={openNewOrc}>Novo orçamento</Button>
          <Link href="/cadastros/clientes">
            <Button>Clientes</Button>
          </Link>
        </>
      }
    >
      <QuickLinks
        links={[
          { href: "/cadastros/clientes", label: "Clientes" },
          { href: "/producao", label: "Produção" },
          { href: "/vendas", label: "Vendas" },
        ]}
      />

      <KpiStrip
        items={[
          { label: "Agenda", value: agenda.length },
          { label: "Orçamentos", value: orcamentos.length },
          { label: "Valor orçamentos", value: money(orcamentos.reduce((s, o) => s + o.total, 0)) },
          { label: "Clientes", value: clientes.length },
        ]}
      />

      <Tabs
        defaultActiveKey="agenda"
        items={[
          { key: "agenda", label: "Agenda", children: agendaTab },
          { key: "orcamentos", label: "Orçamentos", children: orcTab },
        ]}
      />

      <CrudDialog
        open={agendaOpen}
        onOpenChange={(v) => {
          if (!v) {
            setAgendaOpen(false);
            setEditingJob(null);
          } else setAgendaOpen(true);
        }}
        title={editingJob ? "Editar agendamento" : "Agendar pintura"}
        wide
      >
        <Row gutter={16}>
          <Col xs={24} md={12}>
            <Field label="Data">
              <DatePicker
                format="DD/MM/YYYY"
                value={jobForm.data ? dayjs(jobForm.data) : null}
                onChange={(d) => setJobForm({ ...jobForm, data: d ? d.format("YYYY-MM-DD") : "" })}
                style={{ width: "100%" }}
              />
            </Field>
          </Col>
          <Col xs={24} md={12}>
            <Field label="Status">
              <Select
                value={jobForm.status}
                onChange={(v) => setJobForm({ ...jobForm, status: v })}
                style={{ width: "100%" }}
                options={Object.entries(STATUS_LABEL).map(([k, v]) => ({ value: k, label: v }))}
              />
            </Field>
          </Col>
          <Col xs={24}>
            <Field label="Cliente">
              <ClienteSelect
                clientes={clientes}
                value={agendaClienteId}
                onChange={(id) => setAgendaClienteId(id)}
              />
            </Field>
          </Col>
          <Col xs={24} md={12}>
            <Field label="Cor">
              <Input
                placeholder="Branco"
                value={jobForm.cor}
                onChange={(e) => setJobForm({ ...jobForm, cor: e.target.value })}
              />
            </Field>
          </Col>
          <Col xs={24} md={12}>
            <Field label="Código RAL">
              <Input
                placeholder="RAL 9010"
                value={jobForm.ral}
                onChange={(e) => setJobForm({ ...jobForm, ral: e.target.value })}
              />
            </Field>
          </Col>
          <Col xs={24}>
            <Field label="Observação">
              <Input
                value={jobForm.observacao}
                onChange={(e) => setJobForm({ ...jobForm, observacao: e.target.value })}
              />
            </Field>
          </Col>
        </Row>
        <Button type="primary" disabled={!agendaClienteId} onClick={() => void salvarAgenda()}>
          {editingJob ? "Salvar alterações" : "Agendar"}
        </Button>
      </CrudDialog>

      <CrudDialog
        open={orcOpen}
        onOpenChange={(v) => {
          if (!v) {
            setOrcOpen(false);
            setEditingOrc(null);
          } else setOrcOpen(true);
        }}
        title={editingOrc ? "Editar orçamento" : "Novo orçamento de pintura"}
        description="Total = área × unitário (pode sobrescrever)."
        wide
      >
        <Row gutter={16}>
          <Col xs={24} md={12}>
            <Field label="Número">
              <Input
                placeholder="P-001"
                value={orcForm.numero}
                onChange={(e) => setOrcForm({ ...orcForm, numero: e.target.value })}
              />
            </Field>
          </Col>
          <Col xs={24} md={12}>
            <Field label="Vendedor">
              <Input
                value={orcForm.vendedor}
                onChange={(e) => setOrcForm({ ...orcForm, vendedor: e.target.value })}
              />
            </Field>
          </Col>
          <Col xs={24}>
            <Field label="Cliente">
              <ClienteSelect
                clientes={clientes}
                value={orcClienteId}
                onChange={(id, c) => {
                  setOrcClienteId(id);
                  if (c?.telefone) setOrcForm((prev) => ({ ...prev, whatsapp: c.telefone }));
                }}
              />
            </Field>
          </Col>
          <Col xs={24} md={12}>
            <Field label="WhatsApp">
              <Input
                placeholder="Preenchido pelo cadastro do cliente"
                value={orcForm.whatsapp}
                onChange={(e) => setOrcForm({ ...orcForm, whatsapp: e.target.value })}
              />
            </Field>
          </Col>
          <Col xs={24} md={12}>
            <Field label="Fornecedor (pó)">
              <Input
                value={orcForm.fornecedor}
                onChange={(e) => setOrcForm({ ...orcForm, fornecedor: e.target.value })}
              />
            </Field>
          </Col>
          <Col xs={24} md={12}>
            <Field label="Unidade">
              <Select
                value={orcForm.unidade}
                onChange={(v) => setOrcForm({ ...orcForm, unidade: v })}
                style={{ width: "100%" }}
                options={[
                  { value: "m²", label: "Metro quadrado (m²)" },
                  { value: "m", label: "Metro linear" },
                  { value: "un", label: "Unidade" },
                ]}
              />
            </Field>
          </Col>
          <Col xs={12} md={6}>
            <Field label="Cor">
              <Input
                value={orcForm.cor}
                onChange={(e) => setOrcForm({ ...orcForm, cor: e.target.value })}
              />
            </Field>
          </Col>
          <Col xs={12} md={6}>
            <Field label="RAL">
              <Input
                value={orcForm.ral}
                onChange={(e) => setOrcForm({ ...orcForm, ral: e.target.value })}
              />
            </Field>
          </Col>
          <Col xs={12} md={8}>
            <Field label="Área">
              <InputNumber
                min={0}
                step={0.01}
                decimalSeparator=","
                value={orcForm.area}
                onChange={(v) => setOrcForm({ ...orcForm, area: Number(v ?? 0) })}
                style={{ width: "100%" }}
              />
            </Field>
          </Col>
          <Col xs={12} md={8}>
            <Field label="Valor unitário (R$)">
              <InputNumber
                min={0}
                step={0.01}
                decimalSeparator=","
                value={orcForm.unitario}
                onChange={(v) => setOrcForm({ ...orcForm, unitario: Number(v ?? 0) })}
                style={{ width: "100%" }}
              />
            </Field>
          </Col>
          <Col xs={24} md={8}>
            <Field label="Total (opcional — override)" hint="Vazio = área × unitário">
              <InputNumber
                min={0}
                step={0.01}
                decimalSeparator=","
                value={orcForm.total ?? undefined}
                onChange={(v) => setOrcForm({ ...orcForm, total: v == null ? null : Number(v) })}
                style={{ width: "100%" }}
              />
            </Field>
          </Col>
          <Col xs={24}>
            <Field label="Observação">
              <Input
                value={orcForm.observacao}
                onChange={(e) => setOrcForm({ ...orcForm, observacao: e.target.value })}
              />
            </Field>
          </Col>
        </Row>

        <Space>
          <Button
            type="primary"
            disabled={!orcClienteId || orcForm.area <= 0 || orcForm.unitario <= 0}
            onClick={() => void salvarOrc()}
          >
            {editingOrc ? "Salvar alterações" : "Salvar orçamento"}
          </Button>
          <Text type="secondary">
            Total previsto: {money(orcForm.total ?? orcForm.area * orcForm.unitario)}
          </Text>
        </Space>
      </CrudDialog>
    </ModuleFrame>
  );
}
