"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, Card, Col, Empty, Flex, Modal, Row, Space, Typography } from "antd";
import { ArrowRightOutlined } from "@ant-design/icons";
import { ModuleFrame, StatusPill, KpiStrip, QuickLinks } from "@/components/ModuleFrame";
import { ListToolbar } from "@/components/patterns/CrudDialog";
import { useFeedback } from "@/lib/feedback";

const { Text } = Typography;

export const PRODUCAO_COLS = [
  { id: "aguardando_fabricacao", label: "Aguardando fabricação" },
  { id: "em_fabricacao", label: "Em fabricação" },
  { id: "aguardando_entrega", label: "Aguardando entrega" },
  { id: "entregue", label: "Entregue" },
] as const;

const NEXT_LABEL: Record<string, string> = {
  aguardando_fabricacao: "Em fabricação",
  em_fabricacao: "Aguardando entrega",
  aguardando_entrega: "Entregue",
};

export type OfRow = {
  id: string;
  numero: number;
  clienteNome: string;
  status: string;
  propostaId: string | null;
};

export function ProducaoClient({
  ofs,
  avancar,
}: {
  ofs: OfRow[];
  avancar: (id: string) => Promise<{ ok: boolean; error?: string }>;
}) {
  const router = useRouter();
  const feedback = useFeedback();
  const [search, setSearch] = useState("");
  const [target, setTarget] = useState<OfRow | null>(null);
  const [pending, start] = useTransition();

  const emFab = ofs.filter((o) => o.status === "em_fabricacao").length;
  const aguardEntrega = ofs.filter((o) => o.status === "aguardando_entrega").length;
  const entregues = ofs.filter((o) => o.status === "entregue").length;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return ofs;
    return ofs.filter(
      (o) =>
        o.clienteNome.toLowerCase().includes(q) ||
        String(o.numero).includes(q) ||
        o.status.toLowerCase().includes(q)
    );
  }, [ofs, search]);

  return (
    <ModuleFrame
      title="Produção (OF)"
      subtitle="Kanban de ordens — avance o status até a entrega."
      actions={
        <Link href="/gestao">
          <Button>Aprovar propostas</Button>
        </Link>
      }
    >
      <QuickLinks
        links={[
          { href: "/gestao", label: "Gestão" },
          { href: "/expedicao", label: "Expedição" },
          { href: "/estoque", label: "Estoque" },
        ]}
      />

      <KpiStrip
        items={[
          { label: "Total OF", value: ofs.length },
          { label: "Em fabricação", value: emFab },
          { label: "Aguardando entrega", value: aguardEntrega },
          { label: "Entregues", value: entregues, tone: "ok" },
        ]}
      />

      <ListToolbar search={search} onSearchChange={setSearch} searchPlaceholder="Buscar OF ou cliente…" />

      {filtered.length === 0 ? (
        <Card>
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description={
              ofs.length === 0
                ? "Nenhuma OF. Aprove uma proposta em Gestão para gerar ordem de fabricação."
                : "Nenhuma OF neste filtro."
            }
          >
            {ofs.length === 0 ? (
              <Link href="/gestao">
                <Button type="primary">Ir para Gestão</Button>
              </Link>
            ) : null}
          </Empty>
        </Card>
      ) : (
        <Row gutter={[12, 12]} align="top">
          {PRODUCAO_COLS.map((col) => {
            const cards = filtered.filter((o) => o.status === col.id);
            return (
              <Col key={col.id} xs={24} md={12} xl={6}>
                <Card
                  size="small"
                  title={col.label}
                  extra={<Text type="secondary">{cards.length}</Text>}
                  styles={{ body: { background: "#FAFAFA", minHeight: 120 } }}
                >
                  <Space orientation="vertical" size={8} style={{ width: "100%" }}>
                    {cards.map((o) => (
                      <Card key={o.id} size="small" styles={{ body: { padding: 12 } }}>
                        <Text strong style={{ display: "block" }}>
                          OF #{o.numero} · {o.clienteNome}
                        </Text>
                        <Flex wrap align="center" gap={8} style={{ marginTop: 8 }}>
                          <StatusPill>{o.status}</StatusPill>
                          {o.propostaId ? (
                            <Link href={`/propostas/${o.propostaId}/apuracao`}>
                              <Text style={{ fontSize: 12, color: "var(--brand-red)" }}>Proposta</Text>
                            </Link>
                          ) : null}
                        </Flex>
                        {NEXT_LABEL[o.status] ? (
                          <Button
                            type="primary"
                            size="small"
                            block
                            icon={<ArrowRightOutlined />}
                            iconPosition="end"
                            style={{ marginTop: 12 }}
                            onClick={() => setTarget(o)}
                          >
                            Avançar
                          </Button>
                        ) : null}
                      </Card>
                    ))}
                  </Space>
                </Card>
              </Col>
            );
          })}
        </Row>
      )}

      <Modal
        open={Boolean(target)}
        onCancel={() => setTarget(null)}
        title={`Avançar OF #${target?.numero ?? ""}?`}
        okText="Confirmar"
        cancelText="Cancelar"
        confirmLoading={pending}
        onOk={() => {
          if (!target) return;
          start(async () => {
            const res = await avancar(target.id);
            if (!res.ok) {
              feedback.error(res.error || "Falha ao avançar");
              return;
            }
            feedback.success("Status atualizado");
            setTarget(null);
            router.refresh();
          });
        }}
      >
        <p>
          Cliente {target?.clienteNome || "—"}. Próximo status:{" "}
          {target ? NEXT_LABEL[target.status] || "—" : "—"}.
          {target?.status === "aguardando_fabricacao"
            ? " Pode baixar estoque simbólico se houver BOM na proposta."
            : ""}
        </p>
      </Modal>
    </ModuleFrame>
  );
}
