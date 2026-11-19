/** Totais do PDF comercial. Isolado do banco para a prévia e a gravação usarem a mesma conta. */

export function arredondar(valor: number): number {
  const n = Number(valor);
  if (!Number.isFinite(n)) return 0;
  return Math.round(n * 100) / 100;
}

export type ItemParaCalculo = {
  quantidade: number;
  valorUnitario: number;
};

export function calcularTotaisDocumento(
  itens: ItemParaCalculo[],
  descontoTipo: string | null | undefined,
  descontoValor: number | null | undefined,
) {
  const totaisItens = itens.map((item) =>
    arredondar((Number(item.quantidade) || 0) * (Number(item.valorUnitario) || 0)),
  );
  const subtotal = arredondar(totaisItens.reduce((soma, total) => soma + total, 0));

  let desconto = 0;
  if (descontoTipo === "PERCENTUAL") {
    desconto = arredondar((subtotal * (Number(descontoValor) || 0)) / 100);
  } else if (descontoTipo === "FIXO") {
    desconto = arredondar(Number(descontoValor) || 0);
  }
  if (desconto < 0) desconto = 0;
  if (desconto > subtotal) desconto = subtotal;

  return {
    totaisItens,
    subtotal,
    desconto,
    total: arredondar(subtotal - desconto),
  };
}

/** Emissão + validade em dias. */
export function dataValidade(dataEmissao: Date, validadeDias: number): Date {
  const limite = new Date(dataEmissao);
  limite.setDate(limite.getDate() + Math.max(0, Math.trunc(validadeDias) || 0));
  return limite;
}

export const STATUS_TRAVADOS = ["aprovada", "recusada", "expirada"] as const;

export function documentoEditavel(status: string): boolean {
  return !STATUS_TRAVADOS.includes(status as (typeof STATUS_TRAVADOS)[number]);
}

/** Transições do documento comercial. "pronta" é o status que a apuração grava. */
export const TRANSICOES_DOCUMENTO: Record<string, string[]> = {
  rascunho: ["enviado", "aprovada"],
  pronta: ["enviado", "aprovada", "recusada", "expirada"],
  enviado: ["aprovada", "recusada", "expirada", "rascunho"],
  aprovada: ["enviado"],
  recusada: ["enviado"],
  expirada: ["enviado"],
};
