"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Alert, Button, Input, Segmented, Spin, Tag } from "antd";
import { ArrowLeftOutlined, CheckCircleOutlined, DownloadOutlined, EyeOutlined, FilePdfOutlined, SaveOutlined, ShareAltOutlined, WarningOutlined } from "@ant-design/icons";
import { useEhMovel } from "@/hooks/useTela";
import { ModuleFrame } from "@/components/ModuleFrame";
import { money } from "@/lib/utils";
import { valorPorExtenso } from "@/models/services/documento/extenso";
import type { DadosRecibo } from "@/models/services/recibos";
import styles from "./recibos.module.css";

const dataBr = (iso: string) => new Date(iso).toLocaleDateString("pt-BR", { timeZone: "UTC" });

function Campo({ label, value, alerta }: { label: string; value?: string; alerta?: boolean }) {
  return <div className={styles.infoField}><span>{label}</span><strong className={alerta ? styles.missing : undefined}>{value || "Não informado"}</strong></div>;
}

function PreviaVisual({ dados, status }: { dados: DadosRecibo; status: string }) {
  return <div className={styles.paperWrap}><article className={styles.paper} style={{ "--receipt-accent": dados.corTema } as React.CSSProperties} aria-label="Prévia visual do recibo">
    <header className={styles.paperHead}>
      <div className={styles.paperBrand}>
        {dados.empresa.logoUrl ? <img src={dados.empresa.logoUrl} alt="Logo da empresa" /> : <span className={styles.paperMonogram}>{dados.empresa.nome.slice(0, 2).toUpperCase()}</span>}
        <div><strong>{dados.empresa.nome || "Empresa não informada"}</strong><small>{[dados.empresa.cnpj, dados.empresa.endereco].filter(Boolean).join(" · ")}</small></div>
      </div>
      <span className={styles.paperKind}>COMPROVANTE DE RECEBIMENTO</span>
    </header>
    <div className={styles.paperHeading}><div><span>DOCUMENTO FINANCEIRO</span><h2>Recibo</h2></div><div className={styles.paperNumber}>Nº {dados.numero ? String(dados.numero).padStart(6, "0") : "a atribuir"}<small>{dataBr(dados.pagoEm)}</small></div></div>
    <div className={styles.paperSection}><span>RECEBEMOS DE</span><strong>{dados.pagador.nome || "Pagador não informado"}</strong><small>{[dados.pagador.documento, dados.pagador.endereco, dados.pagador.telefone, dados.pagador.email].filter(Boolean).join(" · ")}</small></div>
    <div className={styles.paperAmount}><span>VALOR RECEBIDO</span><strong>{money(dados.valor)}</strong><small>{valorPorExtenso(dados.valor)}</small></div>
    <div className={styles.paperSection}><span>REFERENTE A</span><strong>{dados.descricao}</strong><small>{dados.referencia}</small></div>
    <div className={styles.paperMethods}><span>FORMA DE PAGAMENTO</span>{dados.partes.map((parte, i) => <div key={i}><strong>{parte.forma}</strong><strong>{money(parte.valor)}</strong></div>)}<small>{dados.quitado ? "Quitação do título" : "Pagamento parcial do título"}</small></div>
    {dados.observacoes && <div className={styles.paperSection}><span>OBSERVAÇÕES</span><p>{dados.observacoes}</p></div>}
    <footer className={styles.paperFoot}><span>Operação {dados.operacaoId}</span><span>Gerado por GP Portas</span></footer>
    {status === "cancelado" && <div className={styles.paperStamp}>CANCELADO</div>}
    {(status === "novo" || status === "rascunho") && <div className={styles.paperDraft}>PRÉVIA</div>}
  </article></div>;
}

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
  const [modoPrevia, setModoPrevia] = useState<"visual" | "pdf">("visual");
  const [pdf, setPdf] = useState<string>();
  const [gerando, setGerando] = useState(false);
  const movel = useEhMovel();
  const editavel = status === "novo" || status === "rascunho";
  const urlPdf = `/api/financeiro/recibos/${operacaoId}/pdf`;
  const dados: DadosRecibo = { ...inicial, numero, descricao, observacoes, corTema };

  useEffect(() => {
    if (modoPrevia !== "pdf") return;
    if (!editavel) { setPdf(urlPdf); return; }
    if (descricao.trim().length < 3) return;
    const ctrl = new AbortController();
    const timer = setTimeout(async () => {
      setGerando(true);
      try {
        const res = await fetch(`/api/financeiro/recibos/${operacaoId}/previa`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ descricao, observacoes, corTema }), signal: ctrl.signal });
        if (!res.ok) throw new Error("Não foi possível gerar a prévia do PDF.");
        const blob = await res.blob();
        if (!ctrl.signal.aborted) { setPdf(URL.createObjectURL(blob)); setErro(""); }
      } catch (e) { if (!ctrl.signal.aborted) setErro(e instanceof Error ? e.message : "Falha na prévia"); }
      finally { if (!ctrl.signal.aborted) setGerando(false); }
    }, 650);
    return () => { clearTimeout(timer); ctrl.abort(); };
  }, [descricao, observacoes, corTema, operacaoId, editavel, urlPdf, modoPrevia]);
  useEffect(() => () => { if (pdf?.startsWith("blob:")) URL.revokeObjectURL(pdf); }, [pdf]);

  async function salvar(finalizar: boolean) {
    setOcupado(true); setErro(""); setSucesso("");
    try {
      const res = await fetch(`/api/financeiro/recibos/${operacaoId}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ descricao, observacoes, corTema, finalizar }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Falha ao salvar");
      setStatus(data.status); setNumero(data.numero); setSucesso(finalizar ? "Recibo finalizado e numerado." : "Rascunho salvo.");
      if (finalizar) setPdf(`${urlPdf}?t=${Date.now()}`);
    } catch (e) { setErro(e instanceof Error ? e.message : "Falha ao salvar"); }
    finally { setOcupado(false); }
  }

  async function compartilhar() {
    try {
      const resposta = await fetch(urlPdf);
      if (!resposta.ok) throw new Error("Não foi possível preparar o PDF");
      const arquivo = new File([await resposta.blob()], `recibo-${numero}.pdf`, { type: "application/pdf" });
      if (navigator.canShare?.({ files: [arquivo] })) await navigator.share({ files: [arquivo], title: `Recibo ${numero}` });
      else {
        const link = document.createElement("a"); link.href = URL.createObjectURL(arquivo); link.download = arquivo.name; link.click();
        window.setTimeout(() => URL.revokeObjectURL(link.href), 2000);
        window.open(`https://wa.me/?text=${encodeURIComponent(`Recibo ${numero} — ${inicial.pagador.nome}. Anexe o PDF baixado.`)}`, "_blank");
      }
    } catch (e) { if ((e as Error).name !== "AbortError") setErro(e instanceof Error ? e.message : "Falha ao compartilhar"); }
  }

  return <ModuleFrame title={numero ? `Recibo Nº ${String(numero).padStart(6, "0")}` : "Preparar recibo"} subtitle="Confira o recebimento e personalize o documento antes de finalizar." actions={<Link className={styles.backLink} href="/financeiro/recibos"><ArrowLeftOutlined /> Todos os recibos</Link>}>
    <div className={styles.editorShell}>
      <div className={styles.summary}><div><span className={styles.eyebrow}>RECEBIMENTO REGISTRADO</span><strong>{money(inicial.valor)}</strong><span>{dataBr(inicial.pagoEm)} <span className={styles.dot}>·</span> {inicial.referencia}</span></div><Tag color={status === "cancelado" ? "red" : status === "finalizado" ? "green" : "gold"}>{status === "novo" ? "Ainda não emitido" : status === "rascunho" ? "Rascunho" : status === "finalizado" ? "Finalizado" : "Cancelado"}</Tag></div>
      {status === "cancelado" && <Alert type="error" showIcon message="Recibo cancelado por estorno" description={motivo} />}
      {erro && <Alert type="error" showIcon message={erro} />}
      {sucesso && <Alert type="success" showIcon message={sucesso} />}
      {movel && <Segmented block options={["Editor", "Prévia"]} value={aba} onChange={setAba} className={styles.mobileTabs} />}
      <div className={styles.workspace}>
        {(!movel || aba === "Editor") && <section className={styles.formPanel} aria-label="Dados do recibo">
          <div className={styles.panelHead}><div><span className={styles.eyebrow}>01 · CONFERÊNCIA</span><h2>Dados do recibo</h2></div><span>Origem: A receber</span></div>
          <div className={styles.panelBody}>
            <div className={styles.sectionTitle}>Participantes</div>
            <div className={styles.infoGrid}><Campo label="Recebedor" value={inicial.empresa.nome} /><Campo label="Pagador" value={inicial.pagador.nome} alerta={!inicial.pagador.nome} /><Campo label="CPF / CNPJ" value={inicial.pagador.documento} alerta={!inicial.pagador.documento} /><Campo label="Referência" value={inicial.referencia} /></div>
            {(!inicial.pagador.nome || !inicial.pagador.documento) && <div className={styles.hint}><WarningOutlined /> Dados ausentes? Confira o cadastro do cliente ou a proposta antes de finalizar.</div>}
            <div className={styles.sectionTitle}>Pagamento confirmado</div>
            <div className={styles.paymentRows}>{inicial.partes.map((p, i) => <div key={i}><span>{p.forma}</span><strong>{money(p.valor)}</strong></div>)}</div>
            <div className={styles.paymentFoot}><span>{inicial.quitado ? "Quitação do título" : "Pagamento parcial"}</span><strong>{dataBr(inicial.pagoEm)}</strong></div>
            <div className={styles.sectionTitle}>Personalização</div>
            <label className={styles.formLabel} htmlFor="descricao-recibo">Descrição do que foi pago</label>
            <Input.TextArea id="descricao-recibo" value={descricao} maxLength={1000} showCount onChange={(e) => setDescricao(e.target.value)} disabled={!editavel} autoSize={{ minRows: 2, maxRows: 5 }} />
            <label className={styles.formLabel} htmlFor="observacoes-recibo">Observações <span>opcional</span></label>
            <Input.TextArea id="observacoes-recibo" value={observacoes} maxLength={1500} onChange={(e) => setObservacoes(e.target.value)} disabled={!editavel} autoSize={{ minRows: 2, maxRows: 5 }} placeholder="Informações adicionais que aparecerão no recibo" />
            <label className={styles.formLabel} htmlFor="cor-recibo">Cor do documento</label>
            <div className={styles.colorRow}><input id="cor-recibo" type="color" value={corTema} onChange={(e) => setCorTema(e.target.value)} disabled={!editavel} /><span>Detalhes do cabeçalho e valor</span></div>
          </div>
          <div className={styles.actionBar}>{editavel ? <><Button icon={<SaveOutlined />} loading={ocupado} onClick={() => salvar(false)}>Salvar rascunho</Button><Button type="primary" icon={<CheckCircleOutlined />} loading={ocupado} disabled={descricao.trim().length < 3} onClick={() => salvar(true)}>Finalizar recibo</Button></> : status === "finalizado" ? <><Button icon={<DownloadOutlined />} href={`${urlPdf}?download=1`}>Baixar PDF</Button><Button icon={<FilePdfOutlined />} onClick={() => window.open(urlPdf, "_blank")}>Abrir para imprimir</Button><Button type="primary" icon={<ShareAltOutlined />} onClick={compartilhar}>Compartilhar PDF</Button></> : <span>Documento preservado no histórico para consulta.</span>}</div>
        </section>}
        {(!movel || aba === "Prévia") && <section className={styles.previewPanel} aria-label="Prévia do recibo">
          <div className={styles.previewHead}><div><span className={styles.eyebrow}>02 · VISUALIZAÇÃO</span><h2>Prévia do recibo</h2></div><Segmented size="small" value={modoPrevia} onChange={(v) => setModoPrevia(v as "visual" | "pdf")} options={[{ label: <><EyeOutlined /> Visual</>, value: "visual" }, { label: <><FilePdfOutlined /> PDF</>, value: "pdf" }]} /></div>
          {modoPrevia === "visual" ? <PreviaVisual dados={dados} status={status} /> : <div className={styles.pdfFrame}>{gerando && <div className={styles.pdfLoading}><Spin /> Atualizando PDF…</div>}{pdf ? <iframe title="Prévia do recibo em PDF" src={pdf} /> : <div className={styles.pdfLoading}><Spin /> Gerando PDF…</div>}</div>}
          <div className={styles.previewFoot}>A prévia visual acompanha suas alterações. Use <strong>PDF</strong> para conferir o arquivo final.</div>
        </section>}
      </div>
    </div>
  </ModuleFrame>;
}
