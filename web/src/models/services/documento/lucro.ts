import { arredondar } from "./totais";

export function custoParaLucroEstimado(tipo: string, snapshot: unknown): number | null {
  // "ambos" é tratado como "peca_completa" para cálculo de lucro estimado
  const tiposValidos = ["peca_completa", "revendedor", "ambos"];
  if (!tiposValidos.includes(tipo)) return null;
  if (!snapshot || typeof snapshot !== "object") return null;
  const apuracao = snapshot as Record<string, unknown>;
  if (typeof apuracao.versaoApuracao !== "number" || apuracao.versaoApuracao < 3) return null;
  if (Array.isArray(apuracao.custosPendentes) && apuracao.custosPendentes.length > 0) return null;

  let custo = 0;
  for (const campo of ["custoMateriais", "custoFixo", "custoFrete", "custoInstalacao", "imposto", "comissao"]) {
    const valor = apuracao[campo];
    if (typeof valor !== "number" || !Number.isFinite(valor) || valor < 0) return null;
    custo += valor;
  }
  return arredondar(custo);
}

export type ItemCustoEstimado = {
  descricao: string;
  quantidade: number;
  custoUnitario: number | null;
};

export function custoDeItensParaLucroEstimado(
  tipo: string,
  itens: ItemCustoEstimado[],
): { custo: number | null; pendencias: string[] } {
  if (tipo !== "materiais" && tipo !== "servicos") return { custo: null, pendencias: [] };

  const pendencias = itens
    .filter((item) => item.custoUnitario === null || !Number.isFinite(item.custoUnitario) || item.custoUnitario! < 0)
    .map((item) => item.descricao);
  if (!itens.length) pendencias.push("Inclua itens na proposta comercial");
  if (pendencias.length) return { custo: null, pendencias };

  const custoItens = itens.reduce((soma, item) => soma + item.quantidade * item.custoUnitario!, 0);
  return {
    custo: arredondar(custoItens),
    pendencias: [],
  };
}

export function lucroEstimado(totalComercial: number, custo: number | null): number | null {
  return custo === null ? null : arredondar(totalComercial - custo);
}
