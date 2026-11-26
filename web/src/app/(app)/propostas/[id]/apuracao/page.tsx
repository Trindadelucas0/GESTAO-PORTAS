"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Alert, Button, Checkbox, Flex, InputNumber, Modal, Space, Spin, Typography } from "antd";
import { WizardShell, WizardActions } from "@/components/propostas/WizardShell";
import {
  DataTable,
  FormCard,
  PageSplit,
  StatusPill,
  type Column,
} from "@/components/ModuleFrame";
import { money } from "@/lib/utils";
import { VERSAO_APURACAO_PORTA, type CustoPendente } from "@/models/calc/calcEngine";

const { Text, Title } = Typography;

type BomItem = { desc: string; quantidade: number; unidade: string; custo: number; custoUnit?: number; cat?: string };

type Snap = {
  versaoApuracao?: number;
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
    width: 145,
    render: (_, b) => (
      <Text type="secondary" className="tabular">
        {b.quantidade} {b.unidade}
        {b.cat === "eixo" && !!b.custoUnit && <><br />{money(b.custoUnit)}/m</>}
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
  const [erro, setErro] = useState("");
  const [enviada, setEnviada] = useState(false);
  const [confirmar, setConfirmar] = useState(false);
  const [editandoCustos, setEditandoCustos] = useState(false);
  const [pendentes, setPendentes] = useState<CustoPendente[]>([]);
  const [podeCadastrar, setPodeCadastrar] = useState(false);
  const [valores, setValores] = useState<Record<string, number | null>>({});
  const finalizada = ["aprovada", "recusada", "expirada"].includes(status);
  const custoKey = (item: CustoPendente) => `${item.tipo}:${item.id}`;

  async function load() {
    setLoading(true);
    setErro("");
    try {
      const res = await fetch(`/api/propostas/${id}`);
      const p = await res.json();
      if (!res.ok) throw new Error(p.error || "Falha ao abrir proposta.");
      setCliente(p.clienteNome || "");
      setStatus(p.status || "");
      const jaEnviada = p.status === "enviado" || Boolean(p.enviadoEm);
      setEnviada(jaEnviada);
      setSnap(p.calcSnapshot);
      if (!p.calcSnapshot && !jaEnviada && ["rascunho", "pronta"].includes(p.status)) {
        await calcular(false);
      }
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Falha ao abrir proposta.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function calcular(confirmarEnviada: boolean, preencherCustos = false) {
    setLoading(true);
    setErro("");
    setMsg("");
    try {
      const res = await fetch(`/api/propostas/${id}/calcular`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          confirmarEnviada,
          custos: preencherCustos ? pendentes.map((item) => ({
            tipo: item.tipo, id: item.id, valor: valores[custoKey(item)],
          })) : undefined,
        }),
      });
      const data = await res.json();
      if (Array.isArray(data.custosPendentes)) {
        setPendentes(data.custosPendentes);
        setPodeCadastrar(data.podeCadastrarCustos === true);
        if (!preencherCustos) setValores({});
        if (res.status === 422 && !preencherCustos) return;
        if (res.status !== 422) setEditandoCustos(false);
      }
      if (!res.ok) throw new Error(data.error || "Falha ao calcular.");
      setSnap(data.calc);
      setStatus(data.proposta.status);
      setPendentes([]);
      setEditandoCustos(false);
      if (confirmarEnviada) setMsg("Apuração atualizada. Revise a proposta comercial e reenvie ao cliente.");
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Falha ao calcular.");
    } finally {
      setLoading(false);
    }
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
    setEnviada(true);
    try {
      await navigator.clipboard.writeText(data.url);
      setMsg("Link do cliente copiado.");
    } catch {
      setMsg(data.url);
    }
  }

  if (loading && !snap && !pendentes.length) {
    return (
      <WizardShell propostaId={id} current="apuracao" title="Apuração" subtitle="Calculando…">
        <Flex vertical align="center" gap={12} style={{ padding: 48 }}>
          <Spin />
          <Text type="secondary">Apurando valores e BOM…</Text>
        </Flex>
      </WizardShell>
    );
  }

  const resumo: [string, number][] = snap ? [
    ["Fabricação", snap.valorFabricacao],
    ["Venda", snap.valorVenda],
    ["Custo materiais", snap.custoMateriais],
    ["Imposto", snap.imposto],
    ["Comissão", snap.comissao],
  ] : [];
  const ocupado = loading || pendentes.length > 0 || !snap;

  return (
    <WizardShell
      propostaId={id}
      current="apuracao"
      title="Apuração"
      subtitle={cliente || "Proposta"}
      wide
      actions={status ? <StatusPill>{status}</StatusPill> : null}
    >
      {erro && <Alert type="error" showIcon message={erro} />}
      {pendentes.length > 0 && (
        <Alert
          type="warning"
          showIcon
          message={podeCadastrar ? "Deseja informar os custos agora?" : "Custos pendentes no catálogo"}
          description={`${pendentes.map((item) => item.nome).join(", ")}. ${podeCadastrar ? "Os valores serão gravados no catálogo." : "Solicite o cadastro em Configurações → Materiais e Valores e recalcule."}`}
          action={podeCadastrar && <Button disabled={loading} onClick={() => setEditandoCustos(true)}>Informar custos</Button>}
        />
      )}
      {snap && snap.versaoApuracao !== VERSAO_APURACAO_PORTA && !finalizada && (
        <Alert type="info" showIcon message="Apuração anterior. Clique em Recalcular para aplicar as regras atuais." />
      )}
      {snap && <PageSplit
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
      />}

      <WizardActions>
        {!finalizada && <Button loading={loading} onClick={() => enviada ? setConfirmar(true) : void calcular(false)}>Recalcular</Button>}
        <Button
          disabled={ocupado || finalizada}
          onClick={async () => {
            await fetch(`/api/propostas/${id}`, {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ status: "enviado" }),
            });
            setStatus("enviado");
            setEnviada(true);
            setMsg("Marcada como enviada ao cliente.");
          }}
        >
          Marcar enviada
        </Button>
        <Button disabled={ocupado} onClick={() => void copiarLinkCliente()}>Copiar link</Button>
        <Button disabled={ocupado || finalizada || enviada} onClick={() => void salvar()}>Salvar</Button>
        <Button disabled={ocupado} onClick={() => window.open(`/api/propostas/${id}/pdf`, "_blank")}>PDF</Button>
        <Button disabled={ocupado} onClick={() => router.push(`/propostas/${id}/documento`)}>Proposta comercial</Button>
        {!finalizada ? (
          <Button type="primary" disabled={ocupado} onClick={() => void aprovar()}>
            Aprovar{gerarOf ? " + OF" : ""}
          </Button>
        ) : null}
        <Space style={{ marginInlineStart: "auto" }}>
          <Button type="primary" onClick={() => router.push(`/propostas/${id}/ficha`)}>
            Gerar ficha
          </Button>
        </Space>
      </WizardActions>
      <Modal
        open={confirmar}
        title="Recalcular proposta enviada?"
        okText="Confirmar recálculo"
        cancelText="Cancelar"
        onCancel={() => setConfirmar(false)}
        onOk={() => { setConfirmar(false); void calcular(true); }}
      >
        O valor pode mudar, inclusive no link compartilhado. Revise a proposta antes de reenviar ao cliente.
      </Modal>
      <Modal
        open={editandoCustos}
        title="Custos pendentes"
        okText="Salvar custo e recalcular"
        cancelText="Cancelar"
        confirmLoading={loading}
        okButtonProps={{ disabled: pendentes.some((item) => !(Number(valores[custoKey(item)]) > 0)) }}
        onCancel={() => { if (!loading) setEditandoCustos(false); }}
        onOk={() => void calcular(enviada, true)}
      >
        <Space orientation="vertical" style={{ width: "100%" }}>
          {erro && <Alert type="error" showIcon message={erro} />}
          {pendentes.map((item, i) => {
            const key = custoKey(item);
            const inputId = `custo-pendente-${i}`;
            return (
              <Flex vertical gap={4} key={key}>
                <label htmlFor={inputId}>{item.nome} · R$/{item.unidade}</label>
                <InputNumber
                  id={inputId}
                  min={0.01}
                  step={0.01}
                  decimalSeparator=","
                  value={valores[key] ?? null}
                  onChange={(valor) => setValores((atual) => ({ ...atual, [key]: valor }))}
                  style={{ width: "100%" }}
                />
              </Flex>
            );
          })}
        </Space>
      </Modal>
    </WizardShell>
  );
}
