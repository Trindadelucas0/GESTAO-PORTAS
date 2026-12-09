"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Button, Input, InputNumber, Modal, Popconfirm, Popover, Select, Space, Typography } from "antd";
import { CheckOutlined, DeleteOutlined, PlusOutlined } from "@ant-design/icons";
import { DataTable, StatusPill, type Column } from "@/components/ModuleFrame";
import { useFeedback } from "@/lib/feedback";
import { money } from "@/lib/utils";
import { FORMAS_PAGAMENTO } from "@/lib/financeiro";

const { Text } = Typography;

export type TituloRow = {
  id: string;
  descricao: string;
  pessoaNome: string;
  categoriaNome: string | null;
  vencimentoLabel: string;
  formaPagamento: string;
  valor: number;
  aberto: number;
  statusLabel: string;
  tone: "ok" | "warn" | "danger";
  pago: boolean;
  pagoEmLabel: string | null;
  /** Só em "a pagar": parcela, documento e grupo de parcelas. */
  parcelaLabel?: string;
  documentoTipo?: string | null;
  documentoRef?: string | null;
  grupoId?: string | null;
  grupoInfo?: string | null;
  baixas?: { id: string; operacaoId: string; valor: number; formaPagamento: string; contaNome: string; pagoEmLabel: string; estornado: boolean; estornoMotivo: string }[];
};

type Conta = { id: string; nome: string };

function BaixaForm({
  row,
  contasCaixa,
  acaoLabel,
  onBaixar,
  pending,
}: {
  row: TituloRow;
  contasCaixa: Conta[];
  acaoLabel: string;
  onBaixar: (id: string, partes: { valor: number; formaPagamento: string; contaCaixaId: string }[]) => void;
  pending: boolean;
}) {
  const [partes, setPartes] = useState([{ valor: row.aberto, formaPagamento: "Pix", contaCaixaId: contasCaixa[0]?.id || "" }]);
  const total = partes.reduce((soma, parte) => soma + Number(parte.valor || 0), 0);
  function atualizar(indice: number, patch: Partial<(typeof partes)[number]>) {
    setPartes(partes.map((parte, atual) => atual === indice ? { ...parte, ...patch } : parte));
  }

  return (
    <Space orientation="vertical" size={8} style={{ width: 440 }}>
      {partes.map((parte, indice) => <Space key={indice} align="end" wrap>
        <div style={{ width: 110 }}><Text type="secondary" style={{ fontSize: 12 }}>Valor</Text>
        <InputNumber
          min={0.01}
          max={row.aberto}
          step={0.01}
          decimalSeparator=","
          value={parte.valor}
          onChange={(v) => atualizar(indice, { valor: Number(v ?? 0) })}
          style={{ width: "100%" }}
        />
        </div>
        <div style={{ width: 120 }}><Text type="secondary" style={{ fontSize: 12 }}>Forma</Text>
          <Select value={parte.formaPagamento} onChange={(formaPagamento) => atualizar(indice, { formaPagamento })} style={{ width: "100%" }} options={FORMAS_PAGAMENTO.map((forma) => ({ value: forma, label: forma }))} />
        </div>
        <div style={{ width: 140 }}><Text type="secondary" style={{ fontSize: 12 }}>Conta</Text>
        <Select
          value={parte.contaCaixaId}
          onChange={(contaCaixaId) => atualizar(indice, { contaCaixaId })}
          style={{ width: "100%" }}
          options={contasCaixa.map((c) => ({ value: c.id, label: c.nome }))}
        />
        </div>
        {partes.length > 1 ? <Button danger type="text" icon={<DeleteOutlined />} onClick={() => setPartes(partes.filter((_, atual) => atual !== indice))} /> : null}
      </Space>)}
      <Button size="small" icon={<PlusOutlined />} onClick={() => setPartes([...partes, { valor: Math.max(0, row.aberto - total), formaPagamento: "Pix", contaCaixaId: contasCaixa[0]?.id || "" }])}>Adicionar forma</Button>
      <Text type={Math.abs(total - row.aberto) < 0.01 ? "success" : "secondary"}>Total da baixa: {money(total)} · saldo do título: {money(row.aberto)}</Text>
      <Button
        type="primary"
        block
        loading={pending}
        disabled={total <= 0 || total > row.aberto + 0.001 || partes.some((parte) => !parte.contaCaixaId)}
        onClick={() => onBaixar(row.id, partes)}
      >
        {acaoLabel}
      </Button>
    </Space>
  );
}

export function TitulosTable({
  tipo,
  rows,
  contasCaixa,
  baixar,
  excluir,
  estornar,
  empty,
}: {
  tipo: "receber" | "pagar";
  rows: TituloRow[];
  contasCaixa: Conta[];
  baixar: (formData: FormData) => Promise<unknown>;
  excluir: (formData: FormData) => Promise<unknown>;
  estornar: (formData: FormData) => Promise<unknown>;
  empty?: React.ReactNode;
}) {
  const feedback = useFeedback();
  const [pending, start] = useTransition();
  const [openId, setOpenId] = useState<string | null>(null);
  const [estornoTarget, setEstornoTarget] = useState<{ operacaoId: string; valor: number } | null>(null);
  const [motivoEstorno, setMotivoEstorno] = useState("");
  const acaoLabel = tipo === "receber" ? "Receber" : "Pagar";

  function onBaixar(id: string, partes: { valor: number; formaPagamento: string; contaCaixaId: string }[]) {
    const fd = new FormData();
    fd.set("id", id);
    fd.set("partes", JSON.stringify(partes));
    start(async () => {
      const res = await baixar(fd) as { ok?: boolean; error?: string } | undefined;
      if (res?.ok === false) { feedback.error(res.error || "Erro ao registrar baixa"); return; }
      feedback.success(tipo === "receber" ? "Título recebido" : "Título pago");
      setOpenId(null);
    });
  }

  function onExcluir(id: string) {
    const fd = new FormData();
    fd.set("id", id);
    start(async () => {
      const res = await excluir(fd) as { ok?: boolean; error?: string } | undefined;
      if (res?.ok === false) { feedback.error(res.error || "Não foi possível excluir"); return; }
      feedback.success("Título excluído");
    });
  }

  function onEstornar() {
    if (!estornoTarget) return;
    const fd = new FormData(); fd.set("operacaoId", estornoTarget.operacaoId); fd.set("motivo", motivoEstorno);
    start(async () => {
      const res = await estornar(fd) as { ok?: boolean; error?: string } | undefined;
      if (res?.ok === false) { feedback.error(res.error || "Não foi possível estornar"); return; }
      feedback.success("Baixa estornada"); setEstornoTarget(null); setMotivoEstorno("");
    });
  }

  const isPagar = tipo === "pagar";

  const columns: Column<TituloRow>[] = [
    {
      title: "Título",
      key: "titulo",
      width: 340,
      render: (_, c) => (
        <div style={{ minWidth: 0 }}>
          <Text
            strong
            ellipsis={{ tooltip: c.descricao }}
            style={{ display: "block", maxWidth: 320 }}
          >
            {c.descricao}
          </Text>
          <Text
            type="secondary"
            ellipsis={{ tooltip: c.pessoaNome }}
            style={{ display: "block", maxWidth: 320, fontSize: 12 }}
          >
            {c.pessoaNome}
            {c.grupoInfo ? ` · ${c.grupoInfo}` : ""}
          </Text>
          {c.grupoId ? (
            <Link href={`/financeiro/pagar?grupo=${c.grupoId}`} style={{ display: "block" }}>
              <Text style={{ fontSize: 12, color: "var(--brand-red)" }}>Ver grupo de parcelas</Text>
            </Link>
          ) : null}
        </div>
      ),
    },
    {
      title: "Plano de contas",
      dataIndex: "categoriaNome",
      width: 190,
      render: (v: string | null) => <Text type={v ? undefined : "secondary"}>{v || "Não classificado"}</Text>,
    },
    {
      title: "Vencimento",
      dataIndex: "vencimentoLabel",
      width: 130,
      render: (v: string) => <span className="tabular">{v}</span>,
    },
    ...(isPagar
      ? ([
          {
            title: "Parc.",
            dataIndex: "parcelaLabel",
            align: "center",
            width: 90,
            render: (v?: string) => <span className="tabular">{v || "—"}</span>,
          },
          {
            title: "Doc",
            key: "doc",
            width: 140,
            render: (_: unknown, c: TituloRow) => (
              <div style={{ textTransform: "capitalize" }}>
                {c.documentoTipo || "—"}
                {c.documentoRef ? (
                  <Text type="secondary" style={{ display: "block", fontSize: 11 }}>
                    {c.documentoRef}
                  </Text>
                ) : null}
              </div>
            ),
          },
        ] as Column<TituloRow>[])
      : ([
          {
            title: "Forma",
            dataIndex: "formaPagamento",
            width: 110,
            render: (v: string) => <Text type="secondary">{v}</Text>,
          },
        ] as Column<TituloRow>[])),
    {
      title: "Valor",
      dataIndex: "valor",
      align: "right",
      width: 150,
      sorter: (a, b) => a.valor - b.valor,
      render: (_, c) => (
        <div>
          <Text strong className="tabular">
            {money(c.valor)}
          </Text>
          {!c.pago && c.aberto !== c.valor ? (
            <Text type="secondary" style={{ display: "block", fontSize: 11 }}>
              aberto {money(c.aberto)}
            </Text>
          ) : null}
        </div>
      ),
    },
    {
      title: "Status",
      key: "status",
      width: 140,
      render: (_, c) => (
        <div>
          <StatusPill tone={c.tone}>{c.statusLabel}</StatusPill>
          {c.pagoEmLabel ? (
            <Text type="secondary" style={{ display: "block", fontSize: 11, marginTop: 2 }}>
              em {c.pagoEmLabel}
            </Text>
          ) : null}
        </div>
      ),
    },
    {
      title: "Ações",
      key: "acoes",
      align: "right",
      width: 190,
      render: (_, c) => (
        <Space size={4}>
          {!c.pago ? (
            <Popover
              trigger="click"
              open={openId === c.id}
              onOpenChange={(v) => setOpenId(v ? c.id : null)}
              title={acaoLabel}
              content={
                <BaixaForm
                  row={c}
                  contasCaixa={contasCaixa}
                  acaoLabel={acaoLabel}
                  onBaixar={onBaixar}
                  pending={pending}
                />
              }
            >
              <Button type="link" size="small" icon={<CheckOutlined />}>
                {acaoLabel}
              </Button>
            </Popover>
          ) : null}
          {c.baixas?.length ? <Popover trigger="click" title="Histórico de baixas" content={<Space orientation="vertical" size={8} style={{ maxWidth: 360 }}>
            {c.baixas.map((baixa, indice) => <div key={baixa.id} style={{ borderBottom: "1px solid #eee", paddingBottom: 6 }}>
              <Text delete={baixa.estornado}>{baixa.pagoEmLabel} · {baixa.formaPagamento} · {money(baixa.valor)} · {baixa.contaNome}</Text>
              {baixa.estornado ? <Text type="secondary" style={{ display: "block", fontSize: 11 }}>Estornada: {baixa.estornoMotivo}</Text> : <>{c.baixas?.findIndex((b) => b.operacaoId === baixa.operacaoId) === indice && <><Button type="link" danger size="small" onClick={() => setEstornoTarget({ operacaoId: baixa.operacaoId, valor: baixa.valor })}>Estornar operação</Button>{tipo === "receber" && <Link href={`/financeiro/recibos/${baixa.operacaoId}`}>Gerar / ver recibo</Link>}</>}</>}
            </div>)}
          </Space>}><Button type="link" size="small">Histórico</Button></Popover> : null}
          <Popconfirm
            title="Excluir título?"
            description="Esta ação não pode ser desfeita."
            okText="Excluir"
            cancelText="Cancelar"
            okButtonProps={{ danger: true }}
            onConfirm={() => onExcluir(c.id)}
          >
            <Button type="link" size="small" danger icon={<DeleteOutlined />}>
              Excluir
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return <><DataTable<TituloRow> rows={rows} columns={columns} scrollX={isPagar ? 1370 : 1250} empty={empty} />
    <Modal open={Boolean(estornoTarget)} title="Estornar baixa?" okText="Estornar" okButtonProps={{ danger: true, disabled: motivoEstorno.trim().length < 3 }} confirmLoading={pending} onOk={onEstornar} onCancel={() => setEstornoTarget(null)}>
      <Text>O título e o caixa serão recalculados. O histórico será preservado.</Text>
      <Input.TextArea value={motivoEstorno} onChange={(e) => setMotivoEstorno(e.target.value)} placeholder="Motivo obrigatório" rows={3} style={{ marginTop: 12 }} />
    </Modal>
  </>;
}
