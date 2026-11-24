export const DRE_GRUPOS = [
  { value: "receita_bruta", label: "Receita bruta", tipo: "entrada" },
  { value: "deducoes_receita", label: "Deduções da receita bruta", tipo: "saida" },
  { value: "cmv", label: "Custo das mercadorias vendidas (CMV)", tipo: "saida" },
  { value: "despesas_financeiras", label: "Despesas financeiras", tipo: "saida" },
  { value: "despesas_pessoal", label: "Despesas com pessoal", tipo: "saida" },
  { value: "despesas_vendas", label: "Despesas com vendas", tipo: "saida" },
  { value: "despesas_administrativas", label: "Despesas administrativas", tipo: "saida" },
  { value: "outras_receitas_operacionais", label: "Outras receitas operacionais", tipo: "entrada" },
  { value: "ir_csll", label: "IR e CSLL", tipo: "saida" },
  { value: "fora_dre", label: "Fora da DRE", tipo: "ambos" },
] as const;

export type DreGrupo = (typeof DRE_GRUPOS)[number]["value"];
export type TipoMovimentoDre = "receber" | "pagar";

export type MovimentoDre = {
  valor: number;
  tipo: TipoMovimentoDre;
  categoriaNome: string | null;
  grupoDre: string | null;
};

export type DreGrupoResumo = {
  grupo: DreGrupo;
  label: string;
  total: number;
  contas: { nome: string; valor: number }[];
};

export type DreResumo = {
  grupos: Record<DreGrupo, DreGrupoResumo>;
  receitaBruta: number;
  deducoesReceita: number;
  receitaLiquida: number;
  cmv: number;
  lucroBruto: number;
  despesasOperacionais: number;
  outrasReceitasOperacionais: number;
  resultadoOperacional: number;
  resultadoAntesIrCsll: number;
  irCsll: number;
  resultadoLiquido: number;
  naoClassificados: { nome: string; valor: number }[];
  totalNaoClassificado: number;
  totalForaDre: number;
};

const DRE_GRUPO_SET = new Set<string>(DRE_GRUPOS.map((grupo) => grupo.value));

export function isDreGrupo(value: string): value is DreGrupo {
  return DRE_GRUPO_SET.has(value);
}

export function dreGrupoLabel(value: string | null | undefined) {
  if (!value) return "A classificar";
  return DRE_GRUPOS.find((grupo) => grupo.value === value)?.label || "A classificar";
}

export function dreGrupoAceitaTipo(grupo: DreGrupo, tipo: string) {
  const configuracao = DRE_GRUPOS.find((item) => item.value === grupo);
  if (!configuracao) return false;
  return configuracao.tipo === "ambos" || tipo === configuracao.tipo;
}

function arredondar(valor: number) {
  return Math.round(valor * 100) / 100;
}

export function montarDre(movimentos: MovimentoDre[]): DreResumo {
  const mapas = new Map<DreGrupo, Map<string, number>>();
  for (const grupo of DRE_GRUPOS) mapas.set(grupo.value, new Map());
  const naoClassificados = new Map<string, number>();

  for (const movimento of movimentos) {
    const valor = Math.abs(Number(movimento.valor) || 0);
    if (!valor) continue;
    if (!movimento.grupoDre || !isDreGrupo(movimento.grupoDre)) {
      const nome = movimento.categoriaNome || "Sem plano de contas";
      naoClassificados.set(nome, (naoClassificados.get(nome) || 0) + valor);
      continue;
    }
    const nome = movimento.categoriaNome || "Sem plano de contas";
    const mapa = mapas.get(movimento.grupoDre)!;
    mapa.set(nome, (mapa.get(nome) || 0) + valor);
  }

  const grupos = Object.fromEntries(
    DRE_GRUPOS.map((configuracao) => {
      const contas = [...mapas.get(configuracao.value)!.entries()]
        .map(([nome, valor]) => ({ nome, valor: arredondar(valor) }))
        .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
      return [
        configuracao.value,
        {
          grupo: configuracao.value,
          label: configuracao.label,
          total: arredondar(contas.reduce((soma, conta) => soma + conta.valor, 0)),
          contas,
        },
      ];
    })
  ) as Record<DreGrupo, DreGrupoResumo>;

  const receitaBruta = grupos.receita_bruta.total;
  const deducoesReceita = grupos.deducoes_receita.total;
  const receitaLiquida = arredondar(receitaBruta - deducoesReceita);
  const cmv = grupos.cmv.total;
  const lucroBruto = arredondar(receitaLiquida - cmv);
  const despesasOperacionais = arredondar(
    grupos.despesas_financeiras.total +
      grupos.despesas_pessoal.total +
      grupos.despesas_vendas.total +
      grupos.despesas_administrativas.total
  );
  const outrasReceitasOperacionais = grupos.outras_receitas_operacionais.total;
  const resultadoOperacional = arredondar(lucroBruto - despesasOperacionais + outrasReceitasOperacionais);
  const resultadoAntesIrCsll = resultadoOperacional;
  const irCsll = grupos.ir_csll.total;
  const resultadoLiquido = arredondar(resultadoAntesIrCsll - irCsll);
  const listaNaoClassificados = [...naoClassificados.entries()]
    .map(([nome, valor]) => ({ nome, valor: arredondar(valor) }))
    .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));

  return {
    grupos,
    receitaBruta,
    deducoesReceita,
    receitaLiquida,
    cmv,
    lucroBruto,
    despesasOperacionais,
    outrasReceitasOperacionais,
    resultadoOperacional,
    resultadoAntesIrCsll,
    irCsll,
    resultadoLiquido,
    naoClassificados: listaNaoClassificados,
    totalNaoClassificado: arredondar(listaNaoClassificados.reduce((soma, conta) => soma + conta.valor, 0)),
    totalForaDre: grupos.fora_dre.total,
  };
}

export type DreLinhaExportacao = {
  Descricao: string;
  Valor: number;
  Tipo: "grupo" | "conta" | "subtotal" | "resultado";
};

export function linhasExportacaoDre(dre: DreResumo): DreLinhaExportacao[] {
  const linhas: DreLinhaExportacao[] = [];
  const grupo = (chave: DreGrupo, negativo = false, recuo = "") => {
    const resumo = dre.grupos[chave];
    linhas.push({ Descricao: `${recuo}${negativo ? "(-) " : ""}${resumo.label}`, Valor: negativo ? -resumo.total : resumo.total, Tipo: "grupo" });
    for (const conta of resumo.contas) {
      linhas.push({ Descricao: `${recuo}    ${conta.nome}`, Valor: negativo ? -conta.valor : conta.valor, Tipo: "conta" });
    }
  };

  grupo("receita_bruta");
  grupo("deducoes_receita", true);
  linhas.push({ Descricao: "= Receita líquida", Valor: dre.receitaLiquida, Tipo: "subtotal" });
  grupo("cmv", true);
  linhas.push({ Descricao: "= Lucro bruto", Valor: dre.lucroBruto, Tipo: "subtotal" });
  linhas.push({ Descricao: "(-) Despesas operacionais", Valor: -dre.despesasOperacionais, Tipo: "grupo" });
  grupo("despesas_financeiras", true, "    ");
  grupo("despesas_pessoal", true, "    ");
  grupo("despesas_vendas", true, "    ");
  grupo("despesas_administrativas", true, "    ");
  grupo("outras_receitas_operacionais");
  linhas.push({ Descricao: "= Lucro ou prejuízo operacional", Valor: dre.resultadoOperacional, Tipo: "subtotal" });
  linhas.push({ Descricao: "= Resultado antes do IR e CSLL", Valor: dre.resultadoAntesIrCsll, Tipo: "subtotal" });
  grupo("ir_csll", true);
  linhas.push({ Descricao: "= Lucro ou prejuízo líquido do exercício", Valor: dre.resultadoLiquido, Tipo: "resultado" });
  return linhas;
}
