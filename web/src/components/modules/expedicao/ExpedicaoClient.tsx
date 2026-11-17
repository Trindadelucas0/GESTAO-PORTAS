"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Button,
  Card,
  Empty,
  Flex,
  InputNumber,
  Modal,
  Segmented,
  Space,
  Typography,
} from "antd";
import { PlusOutlined } from "@ant-design/icons";
import {
  ModuleFrame,
  StatusPill,
  FormCard,
  DataTable,
  KpiStrip,
  QuickLinks,
  type Column,
} from "@/components/ModuleFrame";
import { CrudDialog, ListToolbar } from "@/components/patterns/CrudDialog";
import { Field } from "@/components/patterns";
import { useFeedback } from "@/lib/feedback";

const { Text } = Typography;

export type ExpedicaoOf = {
  id: string;
  numero: number;
  clienteNome: string;
  status: string;
  propostaId: string | null;
  pacotes: { codigo: string; volumes: number; etiqueta?: string }[];
};

type Pacote = ExpedicaoOf["pacotes"][number];

type FilterStatus = "todas" | "aguardando_entrega" | "em_fabricacao" | "entregue";

const PACOTE_COLS: Column<Pacote>[] = [
  {
    title: "Código",
    dataIndex: "codigo",
    render: (v: string) => <Text code>{v}</Text>,
  },
  { title: "Volumes", dataIndex: "volumes", align: "right", width: 110 },
  {
    title: "Etiqueta",
    key: "etiqueta",
    render: (_, p) => <Text code>{p.etiqueta || p.codigo}</Text>,
  },
];

export function ExpedicaoClient({
  list,
  addPacote,
  marcarEntregue,
}: {
  list: ExpedicaoOf[];
  addPacote: (id: string, volumes: number) => Promise<{ ok: boolean; error?: string }>;
  marcarEntregue: (id: string) => Promise<{ ok: boolean; error?: string }>;
}) {
  const router = useRouter();
  const feedback = useFeedback();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<FilterStatus>("todas");
  const [pacoteOf, setPacoteOf] = useState<ExpedicaoOf | null>(null);
  const [volumes, setVolumes] = useState(1);
  const [entregueOf, setEntregueOf] = useState<ExpedicaoOf | null>(null);
  const [pending, start] = useTransition();

  const emExpedicao = list.filter((o) => o.status === "aguardando_entrega").length;
  const comPacotes = list.filter((o) => o.pacotes.length > 0).length;
  const entregues = list.filter((o) => o.status === "entregue").length;

  const filtered = useMemo(() => {
    let rows = list;
    if (filter !== "todas") rows = rows.filter((o) => o.status === filter);
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(
      (o) =>
        o.clienteNome.toLowerCase().includes(q) ||
        String(o.numero).includes(q) ||
        o.status.toLowerCase().includes(q)
    );
  }, [list, filter, search]);

  return (
    <ModuleFrame
      title="Expedição"
      subtitle="Pacotes, etiquetas e liberação de entrega."
      actions={
        <Link href="/producao">
          <Button>Ver produção</Button>
        </Link>
      }
    >
      <QuickLinks
        links={[
          { href: "/producao", label: "Produção" },
          { href: "/vendas", label: "Vendas" },
          { href: "/gestao", label: "Gestão" },
        ]}
      />

      <KpiStrip
        items={[
          { label: "Em expedição", value: emExpedicao, hint: "Aguardando entrega" },
          { label: "Com pacotes", value: comPacotes },
          { label: "Entregues", value: entregues, tone: "ok" },
          { label: "Total lista", value: list.length },
        ]}
      />

      <ListToolbar
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Buscar OF ou cliente…"
        actions={
          <Segmented<FilterStatus>
            value={filter}
            onChange={setFilter}
            options={[
              { value: "todas", label: "Todas" },
              { value: "aguardando_entrega", label: "Aguardando" },
              { value: "em_fabricacao", label: "Em fabricação" },
              { value: "entregue", label: "Entregues" },
            ]}
          />
        }
      />

      {filtered.length === 0 ? (
        <Card>
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description={
              list.length === 0
                ? 'Nenhuma OF em expedição. Avance a produção até "Aguardando entrega".'
                : "Nenhuma OF neste filtro."
            }
          >
            {list.length === 0 ? (
              <Link href="/producao">
                <Button type="primary">Ir para Produção</Button>
              </Link>
            ) : null}
          </Empty>
        </Card>
      ) : (
        <Space orientation="vertical" size={16} style={{ width: "100%" }}>
          {filtered.map((o) => (
            <FormCard key={o.id} title={`OF #${o.numero} · ${o.clienteNome}`}>
              <Flex wrap align="center" gap={8} style={{ marginBottom: 12 }}>
                <StatusPill>{o.status}</StatusPill>
                {o.propostaId ? (
                  <Link href={`/propostas/${o.propostaId}/apuracao`}>
                    <Text style={{ color: "var(--brand-red)" }}>Ver proposta</Text>
                  </Link>
                ) : null}
              </Flex>

              {o.pacotes.length === 0 ? (
                <Text type="secondary">Nenhum pacote ainda.</Text>
              ) : (
                <DataTable<Pacote>
                  rows={o.pacotes}
                  columns={PACOTE_COLS}
                  rowKey="codigo"
                  size="small"
                  scrollX={480}
                />
              )}

              <Space wrap style={{ marginTop: 12 }}>
                <Button
                  size="small"
                  icon={<PlusOutlined />}
                  onClick={() => {
                    setVolumes(1);
                    setPacoteOf(o);
                  }}
                >
                  Pacote
                </Button>
                {o.status !== "entregue" ? (
                  <Button size="small" type="primary" onClick={() => setEntregueOf(o)}>
                    Marcar entregue
                  </Button>
                ) : null}
              </Space>
            </FormCard>
          ))}
        </Space>
      )}

      <CrudDialog
        open={Boolean(pacoteOf)}
        onOpenChange={(v) => !v && setPacoteOf(null)}
        title={pacoteOf ? `Adicionar pacote — OF #${pacoteOf.numero}` : "Adicionar pacote"}
        description="Informe a quantidade de volumes do pacote."
      >
        <Field label="Volumes">
          <InputNumber
            min={1}
            value={volumes}
            onChange={(v) => setVolumes(Number(v ?? 1))}
            style={{ width: "100%" }}
          />
        </Field>
        <Button
          type="primary"
          loading={pending}
          disabled={volumes < 1}
          onClick={() => {
            if (!pacoteOf) return;
            start(async () => {
              const res = await addPacote(pacoteOf.id, volumes);
              if (!res.ok) {
                feedback.error(res.error || "Falha ao adicionar");
                return;
              }
              feedback.success("Pacote adicionado");
              setPacoteOf(null);
              router.refresh();
            });
          }}
        >
          Adicionar
        </Button>
      </CrudDialog>

      <Modal
        open={Boolean(entregueOf)}
        onCancel={() => setEntregueOf(null)}
        title={`Marcar OF #${entregueOf?.numero ?? ""} como entregue?`}
        okText="Confirmar entrega"
        cancelText="Cancelar"
        confirmLoading={pending}
        onOk={() => {
          if (!entregueOf) return;
          start(async () => {
            const res = await marcarEntregue(entregueOf.id);
            if (!res.ok) {
              feedback.error(res.error || "Falha ao marcar");
              return;
            }
            feedback.success("OF entregue");
            setEntregueOf(null);
            router.refresh();
          });
        }}
      >
        <p>
          Cliente {entregueOf?.clienteNome || "—"}. O status passará para entregue na produção e
          expedição.
        </p>
      </Modal>
    </ModuleFrame>
  );
}
