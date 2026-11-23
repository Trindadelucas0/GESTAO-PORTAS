"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, Checkbox, Modal, Segmented, Typography } from "antd";
import { PlusOutlined } from "@ant-design/icons";
import {
  ModuleFrame,
  StatusPill,
  DataTable,
  KpiStrip,
  QuickLinks,
  type Column,
} from "@/components/ModuleFrame";
import { ListToolbar, RowActions } from "@/components/patterns/CrudDialog";
import { useFeedback } from "@/lib/feedback";
import { money } from "@/lib/utils";
import { PlanoPagamentoEditor } from "@/components/modules/financeiro/PlanoPagamentoEditor";
import type { PlanoPagamentoParte } from "@/lib/planoPagamento";
import dayjs from "dayjs";

const { Text } = Typography;

export type GestaoRow = {
  id: string;
  numero: number;
  clienteNome: string;
  status: string;
  valorFinal: number;
  custo: number;
  venda: number;
  margem: number;
};

type FilterStatus = "todas" | "pendentes" | "aprovadas" | "recusadas";

function canDecide(p: GestaoRow) {
  return p.status !== "aprovada" && p.status !== "recusada" && p.valorFinal > 0;
}

export function GestaoClient({
  list,
  aprovar,
  recusar,
}: {
  list: GestaoRow[];
  aprovar: (
    id: string,
    gerarOf: boolean,
    planoJson: string
  ) => Promise<{ ok: boolean; ofId?: string | null; error?: string }>;
  recusar: (id: string) => Promise<{ ok: boolean; error?: string }>;
}) {
  const router = useRouter();
  const feedback = useFeedback();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<FilterStatus>("todas");
  const [approveTarget, setApproveTarget] = useState<GestaoRow | null>(null);
  const [gerarOf, setGerarOf] = useState(true);
  const [plano, setPlano] = useState<PlanoPagamentoParte[]>([{ modo: "percentual", valor: 100, formaPagamento: "Pix", parcelas: 1, primeiroVencimento: dayjs().add(30, "day").format("YYYY-MM-DD") }]);
  const [refuseTarget, setRefuseTarget] = useState<GestaoRow | null>(null);
  const [pending, start] = useTransition();

  const pendentes = list.filter((p) => canDecide(p)).length;
  const aprovadas = list.filter((p) => p.status === "aprovada").length;
  const recusadas = list.filter((p) => p.status === "recusada").length;

  const filtered = useMemo(() => {
    let rows = list;
    if (filter === "pendentes") rows = rows.filter(canDecide);
    if (filter === "aprovadas") rows = rows.filter((p) => p.status === "aprovada");
    if (filter === "recusadas") rows = rows.filter((p) => p.status === "recusada");
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(
      (p) =>
        p.clienteNome.toLowerCase().includes(q) ||
        String(p.numero).includes(q) ||
        p.status.toLowerCase().includes(q)
    );
  }, [list, filter, search]);

  const columns: Column<GestaoRow>[] = [
    {
      title: "Proposta",
      key: "proposta",
      render: (_, p) => (
        <Link href={`/propostas/${p.id}/apuracao`}>
          <Text strong>
            #{p.numero} · {p.clienteNome || "—"}
          </Text>
        </Link>
      ),
    },
    {
      title: "Custo",
      dataIndex: "custo",
      align: "right",
      width: 130,
      render: (v: number) => <span className="tabular">{money(v)}</span>,
    },
    {
      title: "Venda",
      dataIndex: "venda",
      align: "right",
      width: 140,
      sorter: (a, b) => a.venda - b.venda,
      render: (v: number) => (
        <Text strong className="tabular">
          {money(v)}
        </Text>
      ),
    },
    {
      title: "Margem",
      dataIndex: "margem",
      align: "right",
      width: 110,
      sorter: (a, b) => a.margem - b.margem,
      render: (v: number) => <span className="tabular">{v.toFixed(1)}%</span>,
    },
    {
      title: "Status",
      dataIndex: "status",
      width: 130,
      render: (status: string) => <StatusPill>{status}</StatusPill>,
    },
    {
      title: "Ações",
      key: "acoes",
      align: "right",
      width: 260,
      render: (_, p) => (
        <RowActions>
          <Link href={`/propostas/${p.id}/apuracao`}>
            <Button size="small">Ver</Button>
          </Link>
          {canDecide(p) ? (
            <>
              <Button
                size="small"
                type="primary"
                onClick={() => {
                  setGerarOf(true);
                  setPlano([{ modo: "percentual", valor: 100, formaPagamento: "Pix", parcelas: 1, primeiroVencimento: dayjs().add(30, "day").format("YYYY-MM-DD") }]);
                  setApproveTarget(p);
                }}
              >
                Aprovar
              </Button>
              <Button size="small" danger onClick={() => setRefuseTarget(p)}>
                Recusar
              </Button>
            </>
          ) : null}
        </RowActions>
      ),
    },
  ];

  return (
    <ModuleFrame
      title="Gestão de propostas"
      subtitle="Custo × venda × margem — aprovar gera venda, contas a receber e OF."
      actions={
        <Link href="/propostas/nova">
          <Button type="primary" icon={<PlusOutlined />}>
            Nova proposta
          </Button>
        </Link>
      }
    >
      <QuickLinks
        links={[
          { href: "/propostas", label: "Propostas" },
          { href: "/producao", label: "Produção" },
          { href: "/vendas", label: "Vendas" },
          { href: "/financeiro/receber", label: "A receber" },
        ]}
      />

      <KpiStrip
        items={[
          { label: "Total", value: list.length },
          { label: "Prontas p/ aprovar", value: pendentes, hint: "Com valor e não decididas" },
          { label: "Aprovadas", value: aprovadas, tone: "ok" },
          { label: "Recusadas", value: recusadas, tone: "danger" },
        ]}
      />

      <ListToolbar
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Buscar nº ou cliente…"
        actions={
          <Segmented<FilterStatus>
            value={filter}
            onChange={setFilter}
            options={[
              { value: "todas", label: "Todas" },
              { value: "pendentes", label: "Pendentes" },
              { value: "aprovadas", label: "Aprovadas" },
              { value: "recusadas", label: "Recusadas" },
            ]}
          />
        }
      />

      <DataTable<GestaoRow>
        rows={filtered}
        columns={columns}
        empty={list.length === 0 ? "Sem propostas. Crie a primeira." : "Nenhuma proposta neste filtro."}
      />

      <Modal
        width={900}
        open={Boolean(approveTarget)}
        onCancel={() => setApproveTarget(null)}
        title={`Aprovar proposta #${approveTarget?.numero ?? ""}?`}
        okText={gerarOf ? "Aprovar + OF" : "Aprovar"}
        cancelText="Cancelar"
        confirmLoading={pending}
        onOk={() => {
          if (!approveTarget) return;
          start(async () => {
            const res = await aprovar(approveTarget.id, gerarOf, JSON.stringify(plano));
            if (!res.ok) {
              feedback.error(res.error || "Falha ao aprovar");
              return;
            }
            feedback.success(res.ofId ? "Aprovada — indo para produção" : "Aprovada");
            setApproveTarget(null);
            if (res.ofId) router.push("/producao");
            else router.refresh();
          });
        }}
      >
        <p>
          Cliente {approveTarget?.clienteNome || "—"}. Venda {money(approveTarget?.venda || 0)}. Isso
          cria venda e conta a receber.
        </p>
        <Checkbox checked={gerarOf} onChange={(e) => setGerarOf(e.target.checked)}>
          Abrir ordem de produção (OF)
        </Checkbox>
        <div style={{ marginTop: 16 }}>
          <PlanoPagamentoEditor value={plano} onChange={setPlano} total={approveTarget?.venda || 0} formaPadrao="Pix" />
        </div>
      </Modal>

      <Modal
        open={Boolean(refuseTarget)}
        onCancel={() => setRefuseTarget(null)}
        title={`Recusar proposta #${refuseTarget?.numero ?? ""}?`}
        okText="Recusar"
        okButtonProps={{ danger: true }}
        cancelText="Cancelar"
        confirmLoading={pending}
        onOk={() => {
          if (!refuseTarget) return;
          start(async () => {
            const res = await recusar(refuseTarget.id);
            if (!res.ok) {
              feedback.error(res.error || "Falha ao recusar");
              return;
            }
            feedback.success("Proposta recusada");
            setRefuseTarget(null);
            router.refresh();
          });
        }}
      >
        <p>
          O status passará para recusada. Esta ação pode ser revista depois no cadastro de propostas.
        </p>
      </Modal>
    </ModuleFrame>
  );
}
