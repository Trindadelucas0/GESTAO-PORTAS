"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Alert, Button, Checkbox, Flex, Space, Spin, Typography } from "antd";
import { WizardShell, WizardActions } from "@/components/propostas/WizardShell";
import {
  DataTable,
  FormCard,
  PageSplit,
  StatusPill,
  type Column,
} from "@/components/ModuleFrame";
import { money } from "@/lib/utils";

const { Text, Title } = Typography;

type BomItem = { desc: string; quantidade: number; unidade: string; custo: number };

type Snap = {
  valorFinal: number;
  valorFabricacao: number;
  valorVenda: number;
  custoMateriais: number;
  imposto: number;
  comissao: number;
  bom: BomItem[];
  motor?: { nome: string };
  eixo?: { nome: string };
};

const BOM_COLS: Column<BomItem & { key: number }>[] = [
  { title: "Item", dataIndex: "desc" },
  {
    title: "Qtd",
    key: "qtd",
    width: 120,
    render: (_, b) => (
      <Text type="secondary" className="tabular">
        {b.quantidade} {b.unidade}
      </Text>
    ),
  },
  {
    title: "Custo",
    dataIndex: "custo",
    align: "right",
    width: 140,
    render: (v: number) => (
      <Text strong className="tabular">
        {money(v)}
      </Text>
    ),
  },
];

export default function ApuracaoPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [snap, setSnap] = useState<Snap | null>(null);
  const [cliente, setCliente] = useState("");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [gerarOf, setGerarOf] = useState(true);
  const [msg, setMsg] = useState("");

  async function load() {
    setLoading(true);
    const res = await fetch(`/api/propostas/${id}`);
    const p = await res.json();
    setCliente(p.clienteNome || "");
    setStatus(p.status || "");
    if (!p.calcSnapshot) {
      await fetch(`/api/propostas/${id}/calcular`, { method: "POST" });
      const res2 = await fetch(`/api/propostas/${id}`);
      const p2 = await res2.json();
      setSnap(p2.calcSnapshot);
      setStatus(p2.status || "");
    } else {
      setSnap(p.calcSnapshot);
    }
    setLoading(false);
  }

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function recalcular() {
    setLoading(true);
    await fetch(`/api/propostas/${id}/calcular`, { method: "POST" });
    await load();
  }

  async function salvar() {
    await fetch(`/api/propostas/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "pronta" }),
    });
    setStatus("pronta");
    setMsg("Proposta salva como pronta.");
  }

  async function aprovar() {
    setMsg("");
    const res = await fetch(`/api/propostas/${id}/aprovar`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ gerarOf }),
    });
    const data = await res.json();
    if (!res.ok) {
      setMsg(data.error || "Falha ao aprovar");
      return;
    }
    setStatus("aprovada");
    if (data.ofId) {
      router.push("/producao");
    } else {
      setMsg("Aprovada sem OF — venda e conta a receber criadas.");
    }
  }

  async function copiarLinkCliente() {
    setMsg("");
    const res = await fetch(`/api/propostas/${id}/compartilhar`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    const data = await res.json();
    if (!res.ok) {
      setMsg(data.error || "Falha ao gerar link");
      return;
    }
    setStatus(data.status || "enviado");
    try {
      await navigator.clipboard.writeText(data.url);
      setMsg("Link do cliente copiado.");
    } catch {
      setMsg(data.url);
    }
  }

  if (loading || !snap) {
    return (
      <WizardShell propostaId={id} current="apuracao" title="Apuração" subtitle="Calculando…">
        <Flex vertical align="center" gap={12} style={{ padding: 48 }}>
          <Spin />
          <Text type="secondary">Apurando valores e BOM…</Text>
        </Flex>
      </WizardShell>
    );
  }

  const resumo: [string, number][] = [
    ["Fabricação", snap.valorFabricacao],
    ["Venda", snap.valorVenda],
    ["Custo materiais", snap.custoMateriais],
    ["Imposto", snap.imposto],
    ["Comissão", snap.comissao],
  ];

  return (
    <WizardShell
      propostaId={id}
      current="apuracao"
      title="Apuração"
      subtitle={cliente || "Proposta"}
      wide
      actions={status ? <StatusPill>{status}</StatusPill> : null}
    >
      <PageSplit
        side={
          <FormCard>
            <Text type="secondary" style={{ fontSize: 12, textTransform: "uppercase" }}>
              Valor final
            </Text>
            <Title level={2} className="tabular" style={{ margin: "4px 0 16px", color: "var(--brand-red)" }}>
              {money(snap.valorFinal)}
            </Title>

            <Space orientation="vertical" size={8} style={{ width: "100%" }}>
              {resumo.map(([label, val]) => (
                <Flex key={label} justify="space-between" gap={12}>
                  <Text type="secondary">{label}</Text>
                  <Text strong className="tabular">
                    {money(val)}
                  </Text>
                </Flex>
              ))}
            </Space>

            <Text
              type="secondary"
              style={{
                display: "block",
                marginTop: 16,
                paddingTop: 12,
                borderTop: "1px solid var(--border)",
              }}
            >
              {snap.motor?.nome || "—"} · {snap.eixo?.nome || "—"}
            </Text>

            {status !== "aprovada" ? (
              <Checkbox
                checked={gerarOf}
                onChange={(e) => setGerarOf(e.target.checked)}
                style={{ marginTop: 16 }}
              >
                Abrir ordem de produção (OF) ao aprovar
              </Checkbox>
            ) : (
              <Alert
                type="success"
                showIcon
                style={{ marginTop: 16 }}
                message="Já aprovada."
                action={
                  <Button size="small" type="link" onClick={() => router.push("/producao")}>
                    Ver produção
                  </Button>
                }
              />
            )}
            {msg ? <Alert type="info" message={msg} style={{ marginTop: 12 }} /> : null}
          </FormCard>
        }
        main={
          <FormCard title="Composição (BOM)">
            <DataTable
              rows={(snap.bom || []).map((b, i) => ({ ...b, key: i }))}
              columns={BOM_COLS}
              rowKey="key"
              scrollX={480}
              empty="Nenhum item no BOM."
            />
          </FormCard>
        }
      />

      <WizardActions>
        <Button onClick={() => void recalcular()}>Recalcular</Button>
        <Button
          onClick={async () => {
            await fetch(`/api/propostas/${id}`, {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ status: "enviado" }),
            });
            setStatus("enviado");
            setMsg("Marcada como enviada ao cliente.");
          }}
        >
          Marcar enviada
        </Button>
        <Button onClick={() => void copiarLinkCliente()}>Copiar link</Button>
        <Button onClick={() => void salvar()}>Salvar</Button>
        <Button onClick={() => window.open(`/api/propostas/${id}/pdf`, "_blank")}>PDF</Button>
        <Button onClick={() => router.push(`/propostas/${id}/documento`)}>Proposta comercial</Button>
        {status !== "aprovada" ? (
          <Button type="primary" onClick={() => void aprovar()}>
            Aprovar{gerarOf ? " + OF" : ""}
          </Button>
        ) : null}
        <Space style={{ marginInlineStart: "auto" }}>
          <Button type="primary" onClick={() => router.push(`/propostas/${id}/ficha`)}>
            Gerar ficha
          </Button>
        </Space>
      </WizardActions>
    </WizardShell>
  );
}
