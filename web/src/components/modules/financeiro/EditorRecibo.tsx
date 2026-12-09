"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Alert, Button, Card, Input, Segmented, Space, Typography } from "antd";
import { useEhMovel } from "@/hooks/useTela";
import { ModuleFrame } from "@/components/ModuleFrame";
import { money } from "@/lib/utils";
import type { DadosRecibo } from "@/models/services/recibos";

export function EditorRecibo({ operacaoId, inicial, status: inicialStatus, motivo }: { operacaoId: string; inicial: DadosRecibo; status: string; motivo: string }) {
  const [descricao, setDescricao] = useState(inicial.descricao);
  const [observacoes, setObservacoes] = useState(inicial.observacoes);
  const [corTema, setCorTema] = useState(inicial.corTema);
  const [status, setStatus] = useState(inicialStatus);
  const [numero, setNumero] = useState(inicial.numero);
  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [aba, setAba] = useState("Editor");
  const [pdf, setPdf] = useState<string>();
  const movel = useEhMovel();
  const editavel = status === "novo" || status === "rascunho";
  const urlPdf = `/api/financeiro/recibos/${operacaoId}/pdf`;

  useEffect(() => {
    if (!editavel) { setPdf(urlPdf); return; }
    if (descricao.trim().length < 3) return;
    const ctrl = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/financeiro/recibos/${operacaoId}/previa`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ descricao, observacoes, corTema }), signal: ctrl.signal });
        if (!res.ok) throw new Error("Não foi possível atualizar a prévia");
        const blob = await res.blob();
        if (!ctrl.signal.aborted) setPdf(URL.createObjectURL(blob));
      } catch (e) { if (!ctrl.signal.aborted) setErro(e instanceof Error ? e.message : "Erro na prévia"); }
    }, 650);
    return () => { clearTimeout(timer); ctrl.abort(); };
  }, [descricao, observacoes, corTema, operacaoId, editavel, urlPdf]);
  useEffect(() => () => { if (pdf?.startsWith("blob:")) URL.revokeObjectURL(pdf); }, [pdf]);

  async function salvar(finalizar: boolean) {
    setOcupado(true); setErro(""); setSucesso("");
    try {
      const res = await fetch(`/api/financeiro/recibos/${operacaoId}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ descricao, observacoes, corTema, finalizar }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Falha ao salvar");
      setStatus(data.status); setNumero(data.numero); setSucesso(finalizar ? "Recibo finalizado." : "Rascunho salvo.");
      if (finalizar) setPdf(`${urlPdf}?t=${Date.now()}`);
    } catch (e) { setErro(e instanceof Error ? e.message : "Falha ao salvar"); }
    finally { setOcupado(false); }
  }

  async function compartilhar() {
    try {
      const resposta = await fetch(urlPdf);
      if (!resposta.ok) throw new Error("Não foi possível preparar o PDF");
      const arquivo = new File([await resposta.blob()], `recibo-${numero}.pdf`, { type: "application/pdf" });
      if (navigator.canShare?.({ files: [arquivo] })) {
        await navigator.share({ files: [arquivo], title: `Recibo ${numero}` });
      } else {
        const link = document.createElement("a");
        link.href = URL.createObjectURL(arquivo); link.download = arquivo.name; link.click();
        window.setTimeout(() => URL.revokeObjectURL(link.href), 2000);
        window.open(`https://wa.me/?text=${encodeURIComponent(`Recibo ${numero} — ${inicial.pagador.nome}. Anexe o PDF baixado.`)}`, "_blank");
      }
    } catch (e) { if ((e as Error).name !== "AbortError") setErro(e instanceof Error ? e.message : "Falha ao compartilhar"); }
  }

  return <ModuleFrame title={numero ? `Recibo Nº ${String(numero).padStart(6, "0")}` : "Gerar recibo"} subtitle="Dados financeiros preenchidos a partir do recebimento registrado." actions={<Link href="/financeiro/recibos">Voltar aos recibos</Link>}>
    {status === "cancelado" && <Alert type="error" showIcon message="Recibo cancelado por estorno" description={motivo} style={{ marginBottom: 16 }} />}
    {erro && <Alert type="error" showIcon message={erro} style={{ marginBottom: 16 }} />}
    {sucesso && <Alert type="success" showIcon message={sucesso} style={{ marginBottom: 16 }} />}
    {movel && <Segmented block options={["Editor", "Prévia"]} value={aba} onChange={setAba} style={{ marginBottom: 16 }} />}
    <div style={{ display: "grid", gridTemplateColumns: movel ? "1fr" : "minmax(340px, 1fr) minmax(400px, 1.1fr)", gap: 20 }}>
      {(!movel || aba === "Editor") && <Card title="Dados do recibo">
        <p><strong>Recebedor:</strong> {inicial.empresa.nome || "Não informado"}</p>
        <p><strong>Pagador:</strong> {inicial.pagador.nome || "Não informado — confira o cadastro do cliente"}</p>
        <p><strong>CPF/CNPJ:</strong> {inicial.pagador.documento || "Não informado"}</p>
        <p><strong>Referência:</strong> {inicial.referencia}</p>
        <p><strong>Data do recebimento:</strong> {new Date(inicial.pagoEm).toLocaleDateString("pt-BR")}</p>
        <p><strong>Valor:</strong> {money(inicial.valor)} · {inicial.quitado ? "Quitação" : "Pagamento parcial"}</p>
        <p><strong>Formas:</strong> {inicial.partes.map((p) => `${p.forma} ${money(p.valor)}`).join(" + ")}</p>
        <label htmlFor="descricao-recibo">Descrição do que foi pago</label>
        <Input.TextArea id="descricao-recibo" value={descricao} maxLength={1000} onChange={(e) => setDescricao(e.target.value)} disabled={!editavel} rows={3} />
        <label htmlFor="observacoes-recibo" style={{ display: "block", marginTop: 14 }}>Observações</label>
        <Input.TextArea id="observacoes-recibo" value={observacoes} maxLength={1500} onChange={(e) => setObservacoes(e.target.value)} disabled={!editavel} rows={3} />
        <label htmlFor="cor-recibo" style={{ display: "block", marginTop: 14 }}>Cor do documento</label>
        <input id="cor-recibo" type="color" value={corTema} onChange={(e) => setCorTema(e.target.value)} disabled={!editavel} />
        <Space wrap style={{ display: "flex", marginTop: 22 }}>
          {editavel && <><Button loading={ocupado} onClick={() => salvar(false)}>Salvar rascunho</Button><Button type="primary" loading={ocupado} disabled={descricao.trim().length < 3} onClick={() => salvar(true)}>Finalizar recibo</Button></>}
          {!editavel && <><Button href={`${urlPdf}?download=1`} disabled={status === "cancelado"}>Baixar PDF</Button><Button onClick={() => window.open(urlPdf, "_blank")} disabled={status === "cancelado"}>Imprimir</Button><Button disabled={status === "cancelado"} onClick={compartilhar}>Compartilhar PDF</Button></>}
        </Space>
      </Card>}
      {(!movel || aba === "Prévia") && <Card title="Prévia do PDF" styles={{ body: { padding: 0 } }}>
        {pdf ? <iframe title="Prévia do recibo em PDF" src={pdf} style={{ border: 0, width: "100%", height: movel ? "70vh" : "78vh" }} /> : <p style={{ padding: 18 }}>Gerando prévia…</p>}
      </Card>}
    </div>
  </ModuleFrame>;
}
