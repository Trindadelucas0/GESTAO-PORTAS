export type MetaStatus = "agendada" | "em_andamento" | "atingida" | "encerrada";

export type MetaSource = {
  id: string;
  titulo: string;
  periodo: string;
  valorMeta: number;
  tipo: string;
  inicio: Date;
  fim: Date;
};

export type VendaSource = { createdAt: Date; valor: number };

export type MetaDashboardItem = {
  id: string;
  titulo: string;
  periodo: string;
  valorMeta: number;
  inicio: string;
  fim: string;
  realizado: number;
  restante: number;
  progressoPct: number;
  status: MetaStatus;
  diasDecorridos: number;
  diasRestantes: number;
  ritmoNecessario: number;
  projecaoFinal: number | null;
};

export type MetaEvolutionPoint = {
  label: string;
  esperado: number;
  realizado: number | null;
};

export type MetasDashboardPayload = {
  resumo: {
    quantidade: number;
    totalPlanejado: number;
    totalRealizado: number;
    progressoMedio: number;
    atingidas: number;
  };
  situacoes: { name: string; value: number; status: MetaStatus }[];
  metas: MetaDashboardItem[];
  metaSelecionada: MetaDashboardItem | null;
  evolucao: MetaEvolutionPoint[];
};

const DAY_MS = 24 * 60 * 60 * 1000;

function utcStart(value: Date) {
  const date = new Date(value);
  date.setUTCHours(0, 0, 0, 0);
  return date;
}

export function inclusiveEnd(value: Date) {
  const date = new Date(value);
  date.setUTCHours(23, 59, 59, 999);
  return date;
}

function dateKey(value: Date) {
  return value.toISOString().slice(0, 10);
}

function calendarDays(start: Date, end: Date) {
  return Math.max(0, Math.floor((utcStart(end).getTime() - utcStart(start).getTime()) / DAY_MS) + 1);
}

function labelFor(value: Date, kind: "dia" | "semana" | "mes") {
  if (kind === "mes") {
    return new Intl.DateTimeFormat("pt-BR", { month: "short", year: "2-digit", timeZone: "UTC" })
      .format(value)
      .replace(" de ", "/");
  }
  return new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", timeZone: "UTC" }).format(value);
}

function buildBuckets(start: Date, end: Date) {
  const totalDays = calendarDays(start, end);
  const kind: "dia" | "semana" | "mes" = totalDays <= 45 ? "dia" : totalDays <= 180 ? "semana" : "mes";
  const points: { start: Date; end: Date; label: string }[] = [];
  let cursor = utcStart(start);
  const final = inclusiveEnd(end);

  while (cursor <= final) {
    let bucketEnd: Date;
    if (kind === "dia") {
      bucketEnd = inclusiveEnd(cursor);
    } else if (kind === "semana") {
      bucketEnd = inclusiveEnd(new Date(cursor.getTime() + 6 * DAY_MS));
    } else {
      bucketEnd = new Date(Date.UTC(cursor.getUTCFullYear(), cursor.getUTCMonth() + 1, 0, 23, 59, 59, 999));
    }
    if (bucketEnd > final) bucketEnd = final;
    points.push({ start: cursor, end: bucketEnd, label: labelFor(bucketEnd, kind) });
    cursor = utcStart(new Date(bucketEnd.getTime() + 1));
  }
  return points;
}

function enrichMeta(meta: MetaSource, vendas: VendaSource[], now: Date): MetaDashboardItem {
  const inicio = utcStart(meta.inicio);
  const fim = inclusiveEnd(meta.fim);
  const hoje = utcStart(now);
  const vendasPeriodo = vendas.filter((venda) => venda.createdAt >= inicio && venda.createdAt <= fim);
  const realizado = vendasPeriodo.reduce((sum, venda) => sum + venda.valor, 0);
  const progressoPct = meta.valorMeta > 0 ? (realizado / meta.valorMeta) * 100 : 0;
  const totalDias = calendarDays(inicio, fim);
  const diasDecorridos = hoje < inicio ? 0 : Math.min(totalDias, calendarDays(inicio, hoje));
  const diasRestantes = hoje > fim ? 0 : calendarDays(hoje < inicio ? inicio : hoje, fim);
  const restante = Math.max(0, meta.valorMeta - realizado);

  let status: MetaStatus;
  if (realizado >= meta.valorMeta) status = "atingida";
  else if (now < inicio) status = "agendada";
  else if (now > fim) status = "encerrada";
  else status = "em_andamento";

  const projecaoFinal =
    status === "agendada"
      ? null
      : status === "encerrada"
        ? realizado
        : diasDecorridos > 0
          ? (realizado / diasDecorridos) * totalDias
          : null;

  return {
    id: meta.id,
    titulo: meta.titulo,
    periodo: meta.periodo,
    valorMeta: meta.valorMeta,
    inicio: dateKey(inicio),
    fim: dateKey(fim),
    realizado,
    restante,
    progressoPct,
    status,
    diasDecorridos,
    diasRestantes,
    ritmoNecessario: diasRestantes > 0 ? restante / diasRestantes : 0,
    projecaoFinal,
  };
}

function buildEvolution(meta: MetaSource, vendas: VendaSource[], now: Date): MetaEvolutionPoint[] {
  const inicio = utcStart(meta.inicio);
  const fim = inclusiveEnd(meta.fim);
  const totalMs = Math.max(1, fim.getTime() - inicio.getTime());
  const vendasPeriodo = vendas.filter((venda) => venda.createdAt >= inicio && venda.createdAt <= fim);

  return buildBuckets(inicio, fim).map((bucket) => {
    const elapsed = Math.min(1, Math.max(0, (bucket.end.getTime() - inicio.getTime()) / totalMs));
    const isFuture = bucket.start.getTime() > now.getTime();
    const limiteRealizado = bucket.end.getTime() > now.getTime() ? now : bucket.end;
    const realizado = isFuture
      ? null
      : vendasPeriodo
          .filter((venda) => venda.createdAt <= limiteRealizado)
          .reduce((sum, venda) => sum + venda.valor, 0);
    return {
      label: bucket.label,
      esperado: meta.valorMeta * elapsed,
      realizado,
    };
  });
}

export function buildMetasDashboard(
  metas: MetaSource[],
  vendas: VendaSource[],
  selectedId?: string | null,
  now = new Date(),
): MetasDashboardPayload {
  const items = metas.map((meta) => enrichMeta(meta, vendas, now));
  const selectedItem =
    (selectedId ? items.find((meta) => meta.id === selectedId) : undefined) ??
    items.find((meta) => meta.status === "em_andamento") ??
    items[0] ??
    null;
  const selectedSource = selectedItem ? metas.find((meta) => meta.id === selectedItem.id) : null;
  const totalPlanejado = items.reduce((sum, meta) => sum + meta.valorMeta, 0);
  const totalRealizado = items.reduce((sum, meta) => sum + meta.realizado, 0);

  const statusLabels: Record<MetaStatus, string> = {
    agendada: "Agendadas",
    em_andamento: "Em andamento",
    atingida: "Atingidas",
    encerrada: "Encerradas sem atingir",
  };
  const statusOrder: MetaStatus[] = ["atingida", "em_andamento", "agendada", "encerrada"];

  return {
    resumo: {
      quantidade: items.length,
      totalPlanejado,
      totalRealizado,
      progressoMedio: items.length
        ? items.reduce((sum, meta) => sum + meta.progressoPct, 0) / items.length
        : 0,
      atingidas: items.filter((meta) => meta.status === "atingida").length,
    },
    situacoes: statusOrder.map((status) => ({
      name: statusLabels[status],
      value: items.filter((meta) => meta.status === status).length,
      status,
    })),
    metas: items,
    metaSelecionada: selectedItem,
    evolucao: selectedSource ? buildEvolution(selectedSource, vendas, now) : [],
  };
}
