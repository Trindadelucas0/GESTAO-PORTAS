"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Alert, Button, Checkbox, Flex, InputNumber, Modal, Space, Spin, Typography } from "antd";
import { DeleteOutlined } from "@ant-design/icons";
import { WizardShell, WizardActions } from "@/components/propostas/WizardShell";
import { ResumoComercialApuracao } from "@/components/propostas/documento/ResumoComercialApuracao";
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
type ExtraKey = "travaLaminas" | "soleira" | "fitaPvc" | "borrachaSoleira" | "central220v";
type BomRow = BomItem & { key: number; extraKey?: ExtraKey };

type Snap = {
  versaoApuracao?: number;
  valorFinal: number;
  valorFabricacao?: number;
  valorVenda?: number;
  custoMateriais?: number;
  custoSolda?: number;
  custoFixo?: number;
  custoFrete?: number;
  custoInstalacao?: number;
  custoTotal?: number;
  margem?: number;
  imposto?: number;
  impostoPerc?: number;
  comissao?: number;
  comissaoPerc?: number;
  bom: BomItem[];
  motor?: { nome: string };
  central220vInclusa?: boolean;
  eixo?: { nome: string };
};

const BOM_COLS: Column<BomRow>[] = [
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

const EXTRA_POR_CATEGORIA: Record<string, ExtraKey> = {
  trava: "travaLaminas",
  soleira: "soleira",
  fita: "fitaPvc",
  borracha: "borrachaSoleira",
  eletrica: "central220v",
};

const NOME_EXTRA: Record<ExtraKey, string> = {
  travaLaminas: "trava-lâminas",
  soleira: "soleira",
  fitaPvc: "fita PVC",
  borrachaSoleira: "borracha de soleira",
  central220v: "central 220V",
};

export default function ApuracaoPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [snap, setSnap] = useState<Snap | null>(null);
  const [tipoProposta, setTipoProposta] = useState("");
  const [documentoSalvo, setDocumentoSalvo] = useState(false);
  const [cliente, setCliente] = useState("");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [gerarOf, setGerarOf] = useState(true);
  const [msg, setMsg] = useState("");
  const [erro, setErro] = useState("");
  const [enviada, setEnviada] = useState(false);
  const [confirmar, setConfirmar] = useState(false);
  const [extraPendente, setExtraPendente] = useState<ExtraKey | null>(null);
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
      setTipoProposta(p.tipo || "");
      setDocumentoSalvo(p.documentoSalvo === true);
      const ehPorta = p.tipo === "peca_completa" || p.tipo === "revendedor";
      setGerarOf(ehPorta);
      const jaEnviada = p.status === "enviado" || Boolean(p.enviadoEm);
      setEnviada(jaEnviada);
      setSnap(p.calcSnapshot);
      if (ehPorta && !p.calcSnapshot && !jaEnviada && ["rascunho", "pronta"].includes(p.status)) {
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

  async function calcular(confirmarEnviada: boolean, preencherCustos = false, extras?: Partial<Record<ExtraKey, boolean>>) {
    setLoading(true);
    setErro("");
    setMsg("");
    try {
      const res = await fetch(`/api/propostas/${id}/calcular`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          confirmarEnviada,
          extras,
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
        if (res.status === 422 && !preencherCustos) {
          if (extras) setMsg("O extra não foi retirado porque há custos pendentes. Resolva os custos e tente novamente.");
          return;
        }
        if (res.status !== 422) setEditandoCustos(false);
      }
      if (!res.ok) throw new Error(data.error || "Falha ao calcular.");
      setSnap(data.calc);
      setStatus(data.proposta.status);
      setPendentes([]);
      setEditandoCustos(false);
      if (extras) {
        const extra = Object.keys(extras)[0] as ExtraKey;
        setMsg(confirmarEnviada
          ? `Apuração atualizada. Revise a proposta comercial e reenvie ao cliente. ${NOME_EXTRA[extra]} removida da composição.`
          : `${NOME_EXTRA[extra]} removida da composição. Os valores foram recalculados.`);
      } else if (confirmarEnviada) {
        setMsg("Apuração atualizada. Revise a proposta comercial e reenvie ao cliente.");
      }
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Falha ao calcular.");
    } finally {
      setLoading(false);
    }
  }

  function removerExtra(extra: ExtraKey) {
    if (finalizada || loading) return;
    if (enviada) {
      setExtraPendente(extra);
      setConfirmar(true);
      return;
    }
    void calcular(false, false, { [extra]: false });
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

  const regraAtual = (snap?.versaoApuracao ?? 0) >= 3;
  const rotuloFabricacao = regraAtual ? "Custo de fabricação" : "Fabricação";
  const resumo: [string, number][] = snap ? [
    [rotuloFabricacao, snap.valorFabricacao],
    ["Venda", snap.valorVenda],
    ["Custo materiais", snap.custoMateriais],
    ["Imposto", snap.imposto],
    ["Comissão", snap.comissao],
  ].filter((item): item is [string, number] => typeof item[1] === "number") : [];
  const ehPorta = tipoProposta === "peca_completa" || tipoProposta === "revendedor";
  const ocupado = loading || pendentes.length > 0 || (ehPorta && !snap);
  const prontoParaEnviar = !ocupado && (ehPorta || documentoSalvo);
  const fabricacao = snap?.valorFabricacao;
  const temDetalheFabricacao = typeof fabricacao === "number";
  const custoMateriais = snap?.custoMateriais;
  const custoSolda = snap?.custoSolda;
  const custoFrete = snap?.custoFrete;
  const custoInstalacao = snap?.custoInstalacao;
  const custoBase = typeof custoMateriais === "number" && typeof custoSolda === "number"
    ? custoMateriais + custoSolda
    : null;
  const comMargem = typeof fabricacao === "number" && typeof custoFrete === "number"
    ? fabricacao - custoFrete
    : null;
  const custosZero = (snap?.bom || []).filter((item) => item.custo === 0);
  const colunasBom: Column<BomRow>[] = [
    ...BOM_COLS,
    ...(!finalizada ? [{
      title: "",
      key: "acoes",
      width: 130,
      render: (_: unknown, item: BomRow) => item.extraKey ? (
        <Button
          type="link"
          danger
          icon={<DeleteOutlined />}
          disabled={loading || pendentes.length > 0}
          aria-label={`Retirar ${item.desc} do orçamento`}
          onClick={() => removerExtra(item.extraKey!)}
        >
          Retirar
        </Button>
      ) : null,
    }] : []),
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
      {status && !loading && pendentes.length === 0 && (
        <ResumoComercialApuracao key={id} id={id} />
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
              {snap.central220vInclusa && " · Central 220 V inclusa no kit"}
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
          <Space orientation="vertical" size={16} style={{ width: "100%" }}>
            {temDetalheFabricacao ? (
              <FormCard title="Composição dos valores">
                <Space orientation="vertical" size={8} style={{ width: "100%" }}>
                  {[
                    ["Materiais da composição", custoMateriais],
                    ...(regraAtual ? [["Custo fixo", snap.custoFixo]] : [
                      ["Solda", custoSolda],
                      ["Materiais + solda", custoBase],
                      [`Materiais + solda com margem${typeof snap.margem === "number" ? ` (${snap.margem}%)` : ""}`, comMargem],
                    ]),
                    ["Frete", custoFrete],
                    [rotuloFabricacao, fabricacao],
                    ["Instalação", custoInstalacao],
                    ["Venda", snap.valorVenda],
                    [`Comissão${typeof snap.comissaoPerc === "number" ? ` (${snap.comissaoPerc}%)` : ""}`, snap.comissao],
                    [`Imposto${typeof snap.impostoPerc === "number" ? ` (${snap.impostoPerc}%)` : ""}`, snap.imposto],
                    ["Valor final", snap.valorFinal],
                  ].map(([label, value], index, rows) => (
                    <Flex
                      key={String(label)}
                      justify="space-between"
                      gap={12}
                      style={{
                        paddingTop: label === rotuloFabricacao || index === rows.length - 1 ? 8 : 0,
                        borderTop: index === 2 || index === 5 || index === rows.length - 1 ? "1px solid var(--border)" : undefined,
                      }}
                    >
                      <Text type={label === rotuloFabricacao || index === rows.length - 1 ? undefined : "secondary"} strong={label === rotuloFabricacao || index === rows.length - 1}>
                        {String(label)}
                      </Text>
                      <Text strong className="tabular" style={{ textAlign: "right" }}>
                        {typeof value === "number" ? money(value) : "—"}
                      </Text>
                    </Flex>
                  ))}
                </Space>
                <Text type="secondary" style={{ display: "block", marginTop: 12 }}>
                  {regraAtual
                    ? "Custo de fabricação = materiais + custo fixo + frete."
                    : "Regra anterior: fabricação = (materiais + solda) ÷ (1 − margem) + frete."} Instalação é somada depois, na venda.
                </Text>
                {custosZero.length ? (
                  <Alert
                    type="warning"
                    showIcon
                    style={{ marginTop: 12 }}
                    message="Há item(ns) sem custo incluído na fabricação"
                    description={`Estes itens aparecem com custo R$ 0,00 e não acrescentam valor à composição: ${custosZero.map((item) => item.desc).join(", ")}. Confira se o custo está correto em Configurações → Materiais e Valores.`}
                  />
                ) : null}
              </FormCard>
            ) : null}
            <FormCard title="Composição (BOM)" extra={!finalizada ? (
              <Button type="link" onClick={() => router.push(`/propostas/${id}/acabamento`)}>Editar extras</Button>
            ) : null}>
              <DataTable
                rows={(snap.bom || []).map((b, i) => ({ ...b, key: i, extraKey: EXTRA_POR_CATEGORIA[b.cat || ""] }))}
                columns={colunasBom}
                rowKey="key"
                scrollX={560}
                empty="Nenhum item no BOM."
              />
            </FormCard>
          </Space>
        }
      />}

      <WizardActions>
        {!finalizada && ehPorta && <Button loading={loading} onClick={() => enviada ? setConfirmar(true) : void calcular(false)}>Recalcular</Button>}
        <Button
          disabled={!prontoParaEnviar || finalizada}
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
        <Button disabled={!prontoParaEnviar} onClick={() => void copiarLinkCliente()}>Copiar link</Button>
        {ehPorta && <Button disabled={ocupado || finalizada || enviada} onClick={() => void salvar()}>Salvar</Button>}
        <Button disabled={!prontoParaEnviar} onClick={() => window.open(`/api/propostas/${id}/pdf`, "_blank")}>PDF</Button>
        <Button disabled={loading || finalizada} onClick={() => router.push(`/propostas/${id}/documento`)}>Proposta comercial</Button>
        {!finalizada ? (
          <Button type="primary" disabled={!prontoParaEnviar} onClick={() => void aprovar()}>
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
        title={extraPendente ? "Retirar item da proposta enviada?" : "Recalcular proposta enviada?"}
        okText={extraPendente ? "Retirar e recalcular" : "Confirmar recálculo"}
        cancelText="Cancelar"
        onCancel={() => { setConfirmar(false); setExtraPendente(null); }}
        onOk={() => {
          const extra = extraPendente;
          setConfirmar(false);
          setExtraPendente(null);
          if (extra) void calcular(true, false, { [extra]: false });
          else void calcular(true);
        }}
      >
        O valor pode mudar, inclusive no link compartilhado. Revise a proposta comercial antes de reenviar ao cliente.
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
