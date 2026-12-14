"use client";

import { useState, useTransition, type DragEvent } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Button, Card, Dropdown, Empty, Input, Modal, Segmented, Space, Typography } from "antd";
import type { MenuProps } from "antd";
import { DownOutlined } from "@ant-design/icons";
import { money } from "@/lib/utils";
import { useFeedback } from "@/lib/feedback";
import { TRANSICOES_DOCUMENTO } from "@/models/services/documento/totais";
import { PropostasTable, type PropostaRow } from "./PropostasTable";
import { AprovarPropostaModal, type AprovarPropostaAction } from "./AprovarPropostaModal";

const { Text } = Typography;

export const PROPOSTA_COLUNAS = [
  { id: "rascunho", label: "Rascunho" },
  { id: "pronta", label: "Pronta" },
  { id: "enviado", label: "Enviado" },
  { id: "aprovada", label: "Aprovada" },
  { id: "recusada", label: "Recusada" },
  { id: "expirada", label: "Expirada" },
] as const;

const LABEL_TIPO: Record<string, string> = {
  peca_completa: "Porta",
  revendedor: "Revendedor",
  materiais: "Materiais",
  servicos: "Serviços",
};

function destinosDaColuna(status: string) {
  if (status === "aprovada") return [];
  const destinos = TRANSICOES_DOCUMENTO[status] || [];
  return status === "rascunho" ? ["pronta", ...destinos] : destinos;
}

type MudancaPendente = { row: PropostaRow; destino: string };

export function PropostasKanban({
  rows,
  statusFiltro,
  visao,
  excluir,
  aprovar,
}: {
  rows: PropostaRow[];
  statusFiltro: string;
  visao: "kanban" | "lista";
  excluir: (formData: FormData) => Promise<unknown>;
  aprovar: AprovarPropostaAction;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const feedback = useFeedback();
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [hoverColuna, setHoverColuna] = useState<string | null>(null);
  const [pendente, setPendente] = useState<MudancaPendente | null>(null);
  const [approveTarget, setApproveTarget] = useState<PropostaRow | null>(null);
  const [motivo, setMotivo] = useState("");
  const [busy, start] = useTransition();

  function mudarVisao(value: string | number) {
    const params = new URLSearchParams(searchParams.toString());
    if (value === "lista") params.set("visao", "lista");
    else params.delete("visao");
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname);
  }

  function podeMover(row: PropostaRow, destino: string) {
    return destinosDaColuna(row.status).includes(destino) &&
      (destino !== "aprovada" || row.valorFinal > 0);
  }

  function mover(row: PropostaRow, destino: string) {
    if (!podeMover(row, destino)) {
      feedback.error(destino === "aprovada" && row.valorFinal <= 0
        ? "Recalcule a proposta antes de aprovar."
        : "Essa mudança de status não é permitida.");
      return;
    }
    if (destino === "pronta") {
      router.push(`/propostas/${row.id}/apuracao`);
      return;
    }
    if (destino === "aprovada") {
      setApproveTarget(row);
      return;
    }
    setMotivo("");
    setPendente({ row, destino });
  }

  function confirmarMudanca() {
    if (!pendente) return;
    start(async () => {
      try {
        const res = await fetch(`/api/propostas/${pendente.row.id}/situacao`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ situacao: pendente.destino, motivo: pendente.destino === "recusada" ? motivo : undefined }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          feedback.error(data.error || "Não foi possível mudar a situação.");
          return;
        }
        feedback.success("Situação atualizada.");
        setPendente(null);
        router.refresh();
      } catch {
        feedback.error("Não foi possível mudar a situação.");
      }
    });
  }

  function onDrop(event: DragEvent<HTMLDivElement>, destino: string) {
    event.preventDefault();
    setHoverColuna(null);
    const id = event.dataTransfer.getData("text/plain") || draggingId;
    setDraggingId(null);
    const row = rows.find((p) => p.id === id);
    if (row && podeMover(row, destino)) mover(row, destino);
  }

  const colunas = PROPOSTA_COLUNAS.filter((col) => !statusFiltro || col.id === statusFiltro);
  const desconhecidos = rows.filter((p) => !PROPOSTA_COLUNAS.some((col) => col.id === p.status));

  return (
    <>
      <Segmented
        aria-label="Visualização das propostas"
        value={visao}
        onChange={mudarVisao}
        options={[{ label: "Kanban", value: "kanban" }, { label: "Lista", value: "lista" }]}
        style={{ marginBottom: 16 }}
      />
      {visao === "lista" ? (
        <PropostasTable rows={rows} excluir={excluir} empty="Nenhuma proposta encontrada. Crie a primeira ou ajuste os filtros." />
      ) : rows.length === 0 ? (
        <Card><Empty description="Nenhuma proposta encontrada. Crie a primeira ou ajuste os filtros." /></Card>
      ) : (
        <div style={{ display: "flex", gap: 12, overflowX: "auto", paddingBottom: 12 }}>
          {colunas.map((col) => {
            const cards = rows.filter((p) => p.status === col.id);
            const dragging = rows.find((p) => p.id === draggingId);
            const aceita = Boolean(dragging && podeMover(dragging, col.id));
            return (
              <div
                key={col.id}
                onDragOver={(event) => {
                  if (aceita) { event.preventDefault(); setHoverColuna(col.id); }
                }}
                onDragLeave={() => setHoverColuna(null)}
                onDrop={(event) => onDrop(event, col.id)}
                style={{ flex: "0 0 260px", minWidth: 260 }}
              >
                <Card
                  size="small"
                  title={col.label}
                  extra={<Text type="secondary">{cards.length}</Text>}
                  styles={{ body: { minHeight: 150, background: hoverColuna === col.id && aceita ? "#e6f4ff" : "#fafafa" } }}
                >
                  <Space orientation="vertical" size={8} style={{ width: "100%" }}>
                    {cards.map((row) => {
                      const destinos = destinosDaColuna(row.status).filter((destino) => podeMover(row, destino));
                      const items: MenuProps["items"] = destinos.map((destino) => ({
                        key: destino,
                        label: destino === "pronta" ? "Calcular para ficar pronta" : `Mover para ${PROPOSTA_COLUNAS.find((c) => c.id === destino)?.label}`,
                        onClick: () => mover(row, destino),
                      }));
                      return (
                        <Card
                          key={row.id}
                          size="small"
                          draggable={destinos.length > 0}
                          onDragStart={(event) => {
                            event.dataTransfer.setData("text/plain", row.id);
                            setDraggingId(row.id);
                          }}
                          onDragEnd={() => { setDraggingId(null); setHoverColuna(null); }}
                          styles={{ body: { padding: 12 } }}
                        >
                          <Link href={`/propostas/${row.id}/apuracao`}><Text strong>#{row.numero} · {row.clienteNome || "Sem cliente"}</Text></Link>
                          <Text type="secondary" style={{ display: "block", marginTop: 6 }}>{LABEL_TIPO[row.tipo] || row.tipo}</Text>
                          <Text strong className="tabular" style={{ display: "block", marginTop: 6 }}>{money(row.valorFinal)}</Text>
                          <Space wrap size={4} style={{ marginTop: 10 }}>
                            <Link href={`/propostas/${row.id}/documento`}><Button size="small">Proposta</Button></Link>
                            {items.length > 0 ? (
                              <Dropdown menu={{ items }} trigger={["click"]}>
                                <Button size="small">Mover para <DownOutlined /></Button>
                              </Dropdown>
                            ) : null}
                          </Space>
                        </Card>
                      );
                    })}
                    {cards.length === 0 ? <Text type="secondary">Nenhuma proposta</Text> : null}
                  </Space>
                </Card>
              </div>
            );
          })}
          {desconhecidos.length > 0 && !statusFiltro ? (
            <Card size="small" title="Outros status" extra={desconhecidos.length} style={{ minWidth: 260 }}>
              {desconhecidos.map((row) => <p key={row.id}><Link href={`/propostas/${row.id}/apuracao`}>#{row.numero} · {row.clienteNome || "Sem cliente"}</Link></p>)}
            </Card>
          ) : null}
        </div>
      )}

      <Modal
        open={Boolean(pendente)}
        title={`Mover proposta #${pendente?.row.numero ?? ""} para ${PROPOSTA_COLUNAS.find((c) => c.id === pendente?.destino)?.label ?? ""}?`}
        okText="Confirmar mudança"
        cancelText="Cancelar"
        confirmLoading={busy}
        onCancel={() => { if (!busy) setPendente(null); }}
        onOk={confirmarMudanca}
      >
        {pendente?.destino === "recusada" ? (
          <Input.TextArea rows={3} maxLength={1000} placeholder="Motivo informado pelo cliente (opcional)" value={motivo} onChange={(e) => setMotivo(e.target.value)} />
        ) : <p>O status da proposta será atualizado.</p>}
      </Modal>
      <AprovarPropostaModal
        target={approveTarget}
        onClose={() => setApproveTarget(null)}
        onApproved={() => router.refresh()}
        aprovar={aprovar}
      />
    </>
  );
}
