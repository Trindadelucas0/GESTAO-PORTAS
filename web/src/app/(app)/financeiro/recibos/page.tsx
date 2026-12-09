import Link from "next/link";
import { ModuleFrame } from "@/components/ModuleFrame";
import { FinanceiroNav } from "@/components/modules/financeiro/FinanceiroDashboard";
import { prisma } from "@/models/db/prisma";
import { money } from "@/lib/utils";

export default async function RecibosPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; inicio?: string; fim?: string }> }) {
  const sp = await searchParams;
  const q = sp.q?.trim().toLowerCase();
  const inicio = sp.inicio && /^\d{4}-\d{2}-\d{2}$/.test(sp.inicio) ? new Date(`${sp.inicio}T00:00:00`) : null;
  const fim = sp.fim && /^\d{4}-\d{2}-\d{2}$/.test(sp.fim) ? new Date(`${sp.fim}T23:59:59`) : null;
  const recibos = await prisma.recibo.findMany({ where: { ...(sp.status ? { status: sp.status } : {}), ...((inicio && !Number.isNaN(inicio.getTime())) || (fim && !Number.isNaN(fim.getTime())) ? { criadoEm: { ...(inicio && !Number.isNaN(inicio.getTime()) ? { gte: inicio } : {}), ...(fim && !Number.isNaN(fim.getTime()) ? { lte: fim } : {}) } } : {}) }, orderBy: { criadoEm: "desc" } });
  const lista = recibos.filter((r) => {
    const dados = r.dados as { pagador?: { nome?: string }; valor?: number } | null;
    return !q || String(r.numero || "").includes(q) || dados?.pagador?.nome?.toLowerCase().includes(q);
  });
  return <ModuleFrame title="Recibos" subtitle="Documentos emitidos a partir de recebimentos registrados.">
    <FinanceiroNav active="recibos" />
    <form method="get" style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 20 }}>
      <input name="q" aria-label="Buscar número ou cliente" placeholder="Número ou cliente" defaultValue={sp.q || ""} />
      <select name="status" aria-label="Situação" defaultValue={sp.status || ""}><option value="">Todas as situações</option><option value="rascunho">Rascunho</option><option value="finalizado">Finalizado</option><option value="cancelado">Cancelado</option></select>
      <input type="date" name="inicio" aria-label="Data inicial" defaultValue={sp.inicio || ""} />
      <input type="date" name="fim" aria-label="Data final" defaultValue={sp.fim || ""} />
      <button type="submit">Filtrar</button>
    </form>
    {lista.length ? <div style={{ display: "grid", gap: 10 }}>{lista.map((r) => {
      const dados = r.dados as { pagador?: { nome?: string }; valor?: number } | null;
      return <Link key={r.id} href={`/financeiro/recibos/${r.operacaoId}`} style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap", padding: 16, border: "1px solid var(--border)", borderRadius: 8 }}>
        <span><strong>{r.numero ? `Recibo Nº ${String(r.numero).padStart(6, "0")}` : "Rascunho"}</strong> · {dados?.pagador?.nome || "Pagador não informado"}</span>
        <span>{money(dados?.valor || 0)} · {r.status} · {r.criadoEm.toLocaleDateString("pt-BR")}</span>
      </Link>;
    })}</div> : <p>Nenhum recibo encontrado. Em A receber, abra o histórico de uma baixa e escolha Gerar recibo.</p>}
  </ModuleFrame>;
}
