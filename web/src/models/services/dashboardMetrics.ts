import { prisma } from "@/models/db/prisma";
import { isTituloVencido, lastNMonths, saldoAberto, todayIsoDate } from "@/lib/financeiro";
import { saldoAtualTotal } from "@/models/services/baixarTitulo";

export type DashboardMetrics = Awaited<ReturnType<typeof getDashboardMetrics>>;

export async function getDashboardMetrics() {
  const months = lastNMonths(6);
  const rangeStart = months[0].start;
  const hoje = todayIsoDate();
  const now = new Date();
  const mesStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const mesEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);

  const [
    propostasTotal,
    propostas,
    ofs,
    vendasAll,
    vendasPeriodo,
    contas,
    estoqueAll,
    metas,
    saldoAtual,
    recentPropostas,
    recentOfs,
    categorias,
    contasCaixa,
    clientes,
    fornecedores,
  ] = await Promise.all([
    prisma.proposta.count(),
    prisma.proposta.findMany({ select: { id: true, status: true, valorFinal: true, clienteNome: true, numero: true, tipo: true, updatedAt: true } }),
    prisma.ordemProducao.findMany({ select: { id: true, status: true, numero: true, clienteNome: true, updatedAt: true } }),
    prisma.venda.findMany({ where: { createdAt: { gte: rangeStart } } }),
    prisma.venda.findMany({ where: { createdAt: { gte: mesStart, lte: mesEnd } } }),
    prisma.contaFinanceira.findMany({
      where: {
        OR: [{ createdAt: { gte: rangeStart } }, { pagoEm: { gte: rangeStart } }, { status: "pendente" }],
      },
    }),
    prisma.estoqueItem.findMany({ select: { id: true, nome: true, quantidade: true, minimo: true, unidade: true } }),
    prisma.metaFinanceira.findMany({
      where: { inicio: { lte: mesEnd }, fim: { gte: mesStart } },
      orderBy: { inicio: "desc" },
      take: 1,
    }),
    saldoAtualTotal(),
    prisma.proposta.findMany({ orderBy: { updatedAt: "desc" }, take: 5 }),
    prisma.ordemProducao.findMany({ orderBy: { updatedAt: "desc" }, take: 5 }),
    prisma.categoriaFinanceira.findMany({ where: { ativo: true }, orderBy: { nome: "asc" } }),
    prisma.contaCaixa.findMany({ where: { ativo: true }, orderBy: { nome: "asc" } }),
    prisma.cliente.findMany({ orderBy: { nome: "asc" }, take: 200 }),
    prisma.cadastroPessoa.findMany({ where: { tipo: "fornecedor" }, orderBy: { nome: "asc" }, take: 200 }),
  ]);

  const pendentes = contas.filter((c) => c.status === "pendente");
  const receberAberto = pendentes.filter((c) => c.tipo === "receber").reduce((s, c) => s + saldoAberto(c), 0);
  const pagarAberto = pendentes.filter((c) => c.tipo === "pagar").reduce((s, c) => s + saldoAberto(c), 0);
  const receberVencidos = pendentes
    .filter((c) => c.tipo === "receber" && isTituloVencido(c))
    .reduce((s, c) => s + saldoAberto(c), 0);
  const pagarVencidos = pendentes
    .filter((c) => c.tipo === "pagar" && isTituloVencido(c))
    .reduce((s, c) => s + saldoAberto(c), 0);
  const vencidosTotal = receberVencidos + pagarVencidos;

  const pagarHoje = pendentes.filter(
    (c) => c.tipo === "pagar" && c.vencimento && c.vencimento.toISOString().slice(0, 10) === hoje
  );
  const receberHoje = pendentes.filter(
    (c) => c.tipo === "receber" && c.vencimento && c.vencimento.toISOString().slice(0, 10) === hoje
  );

  const ofsAbertas = ofs.filter((o) => o.status !== "entregue").length;
  const propostasAbertas = propostas.filter((p) => !["aprovada", "recusada"].includes(p.status)).length;
  const aprovadas = propostas.filter((p) => p.status === "aprovada").length;
  const taxaAprovacao = propostasTotal > 0 ? (aprovadas / propostasTotal) * 100 : 0;

  const vendasMesValor = vendasPeriodo.reduce((s, v) => s + v.valor, 0);
  const ticketMedio =
    vendasAll.length > 0 ? vendasAll.reduce((s, v) => s + v.valor, 0) / vendasAll.length : 0;

  const baixoEstoque = estoqueAll.filter((i) => i.quantidade <= i.minimo);
  const statusCounts: Record<string, number> = {};
  for (const p of propostas) {
    statusCounts[p.status] = (statusCounts[p.status] || 0) + 1;
  }
  const propostasPorStatus = Object.entries(statusCounts).map(([name, value]) => ({ name, value }));

  const ofStatusOrder = [
    "aguardando_fabricacao",
    "em_fabricacao",
    "aguardando_entrega",
    "entregue",
  ];
  const ofLabels: Record<string, string> = {
    aguardando_fabricacao: "Aguardando",
    em_fabricacao: "Em fab.",
    aguardando_entrega: "Expedição",
    entregue: "Entregue",
  };
  const ofCounts: Record<string, number> = {};
  for (const o of ofs) {
    ofCounts[o.status] = (ofCounts[o.status] || 0) + 1;
  }
  const ofsPorStatus = ofStatusOrder.map((id) => ({
    name: ofLabels[id] || id,
    value: ofCounts[id] || 0,
  }));

  const clienteMap = new Map<string, number>();
  for (const v of vendasAll) {
    const key = v.clienteNome || "Sem cliente";
    clienteMap.set(key, (clienteMap.get(key) || 0) + v.valor);
  }
  const topClientes = [...clienteMap.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([name, valor]) => ({ name, valor }));

  const faturamentoMensal = months.map((m) => {
    const vendasMes = vendasAll
      .filter((v) => v.createdAt >= m.start && v.createdAt <= m.end)
      .reduce((s, v) => s + v.valor, 0);
    const receberMes = contas
      .filter(
        (c) =>
          c.tipo === "receber" &&
          c.status === "pago" &&
          c.pagoEm &&
          c.pagoEm >= m.start &&
          c.pagoEm <= m.end
      )
      .reduce((s, c) => s + c.valor, 0);
    const pagarMes = contas
      .filter(
        (c) =>
          c.tipo === "pagar" &&
          c.status === "pago" &&
          c.pagoEm &&
          c.pagoEm >= m.start &&
          c.pagoEm <= m.end
      )
      .reduce((s, c) => s + c.valor, 0);
    return { label: m.label, vendas: vendasMes, receber: receberMes, pagar: pagarMes, key: m.key };
  });

  const caixaComparativo = [
    { name: "A receber", valor: receberAberto },
    { name: "A pagar", valor: pagarAberto },
    ...(vencidosTotal > 0 ? [{ name: "Vencidos", valor: vencidosTotal }] : []),
  ];

  const meta = metas[0] || null;
  let metaProgresso = 0;
  if (meta) {
    const realizado = vendasAll
      .filter((v) => v.createdAt >= meta.inicio && v.createdAt <= meta.fim)
      .reduce((s, v) => s + v.valor, 0);
    metaProgresso = meta.valorMeta > 0 ? (realizado / meta.valorMeta) * 100 : 0;
  }

  const alertasVencidos = pendentes
    .filter(isTituloVencido)
    .sort((a, b) => (a.vencimento?.getTime() || 0) - (b.vencimento?.getTime() || 0))
    .slice(0, 5)
    .map((c) => ({
      id: c.id,
      tipo: c.tipo,
      descricao: c.descricao,
      valor: saldoAberto(c),
      vencimento: c.vencimento,
    }));

  const alertasEstoque = baixoEstoque
    .slice(0, 5)
    .map((i) => ({
      id: i.id,
      nome: i.nome,
      quantidade: i.quantidade,
      minimo: i.minimo,
      unidade: i.unidade,
    }));

  return {
    saldoAtual,
    receberAberto,
    pagarAberto,
    saldoLiquido: receberAberto - pagarAberto,
    receberVencidos,
    pagarVencidos,
    vencidosTotal,
    totalPagarHoje: pagarHoje.reduce((s, c) => s + saldoAberto(c), 0),
    totalReceberHoje: receberHoje.reduce((s, c) => s + saldoAberto(c), 0),
    qtdPagarHoje: pagarHoje.length,
    qtdReceberHoje: receberHoje.length,
    propostasTotal,
    propostasAbertas,
    ofsAbertas,
    vendasCount: vendasAll.length,
    vendasMesValor,
    ticketMedio,
    taxaAprovacao,
    estoqueItens: estoqueAll.length,
    baixoEstoqueCount: baixoEstoque.length,
    meta: meta
      ? { titulo: meta.titulo, valorMeta: meta.valorMeta, progressoPct: metaProgresso }
      : null,
    faturamentoMensal,
    caixaComparativo,
    propostasPorStatus,
    ofsPorStatus,
    topClientes,
    recentPropostas,
    recentOfs,
    alertasVencidos,
    alertasEstoque,
    categorias,
    contasCaixa,
    clientes,
    fornecedores,
  };
}
