import Link from "next/link";
import { ModuleFrame } from "@/components/ModuleFrame";
import { FinanceiroNav } from "@/components/modules/financeiro/FinanceiroDashboard";
import { prisma } from "@/models/db/prisma";
import { money } from "@/lib/utils";
import styles from "@/components/modules/financeiro/recibos.module.css";

const statusTexto: Record<string, string> = { rascunho: "Rascunho", finalizado: "Finalizado", cancelado: "Cancelado" };

export default async function RecibosPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; inicio?: string; fim?: string }> }) {
  const sp = await searchParams;
  const q = sp.q?.trim().toLowerCase();
  const inicio = sp.inicio && /^\d{4}-\d{2}-\d{2}$/.test(sp.inicio) ? new Date(`${sp.inicio}T00:00:00`) : null;
  const fim = sp.fim && /^\d{4}-\d{2}-\d{2}$/.test(sp.fim) ? new Date(`${sp.fim}T23:59:59`) : null;
  const recibos = await prisma.recibo.findMany({ where: { ...(sp.status ? { status: sp.status } : {}), ...((inicio && !Number.isNaN(inicio.getTime())) || (fim && !Number.isNaN(fim.getTime())) ? { criadoEm: { ...(inicio && !Number.isNaN(inicio.getTime()) ? { gte: inicio } : {}), ...(fim && !Number.isNaN(fim.getTime()) ? { lte: fim } : {}) } } : {}) }, orderBy: { criadoEm: "desc" } });
  const lista = recibos.filter((r) => {
    const dados = r.dados as { pagador?: { nome?: string } } | null;
    return !q || String(r.numero || "").includes(q) || dados?.pagador?.nome?.toLowerCase().includes(q);
  });

  return <ModuleFrame title="Recibos" subtitle="Documentos de recebimentos registrados em A receber.">
    <FinanceiroNav active="recibos" />
    <div className={styles.listIntro}><div><span>HISTÓRICO DE DOCUMENTOS</span><strong>Recibos emitidos</strong></div><span>{lista.length} {lista.length === 1 ? "documento encontrado" : "documentos encontrados"}</span></div>
    <form method="get" className={styles.filters}>
      <label>Buscar recibo<input name="q" placeholder="Número ou cliente" defaultValue={sp.q || ""} /></label>
      <label>Situação<select name="status" defaultValue={sp.status || ""}><option value="">Todas</option><option value="rascunho">Rascunho</option><option value="finalizado">Finalizado</option><option value="cancelado">Cancelado</option></select></label>
      <label>De<input type="date" name="inicio" defaultValue={sp.inicio || ""} /></label>
      <label>Até<input type="date" name="fim" defaultValue={sp.fim || ""} /></label>
      <button type="submit">Filtrar</button>
    </form>
    {lista.length ? <div className={styles.receiptList}>{lista.map((r) => {
      const dados = r.dados as { pagador?: { nome?: string }; valor?: number; referencia?: string } | null;
      return <Link key={r.id} href={`/financeiro/recibos/${r.operacaoId}`} className={styles.receiptRow}>
        <span><strong>{r.numero ? `Nº ${String(r.numero).padStart(6, "0")}` : "Sem número"}</strong><small>{r.criadoEm.toLocaleDateString("pt-BR")}</small></span>
        <span><strong>{dados?.pagador?.nome || "Pagador não informado"}</strong><small>{dados?.referencia || "Recebimento registrado"}</small></span>
        <b>{money(dados?.valor || 0)}</b><span><small>{statusTexto[r.status] || r.status}</small></span><span aria-hidden="true">→</span>
      </Link>;
    })}</div> : <div className={styles.empty}><span aria-hidden="true" style={{ fontSize: 30 }}>▤</span><strong>{q || sp.status || sp.inicio || sp.fim ? "Nenhum recibo neste filtro" : "Ainda não há recibos"}</strong><span>{q || sp.status || sp.inicio || sp.fim ? "Ajuste os filtros para encontrar outro documento." : "Os recibos começam em um pagamento registrado em A receber."}</span><Link href={q || sp.status || sp.inicio || sp.fim ? "/financeiro/recibos" : "/financeiro/receber"}>{q || sp.status || sp.inicio || sp.fim ? "Limpar filtros" : "Ir para A receber"} →</Link></div>}
  </ModuleFrame>;
}
