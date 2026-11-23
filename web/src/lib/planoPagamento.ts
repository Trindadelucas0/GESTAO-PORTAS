import { z } from "zod";
import { FORMAS_PAGAMENTO, type FormaPagamento } from "@/lib/financeiro";

export type PlanoPagamentoParte = {
  modo: "percentual" | "valor";
  valor: number;
  formaPagamento: FormaPagamento;
  parcelas: number;
  primeiroVencimento: string;
};

export type ParcelaPlanejada = {
  valor: number;
  formaPagamento: FormaPagamento;
  vencimento: Date;
  parcelaN: number;
  parcelaTotal: number;
};

const parteSchema = z.object({
  modo: z.enum(["percentual", "valor"]),
  valor: z.coerce.number().positive(),
  formaPagamento: z.enum(FORMAS_PAGAMENTO),
  parcelas: z.coerce.number().int().min(1).max(60),
  primeiroVencimento: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

const planoSchema = z.array(parteSchema).min(1).max(20);

function centavos(valor: number) {
  return Math.round(valor * 100);
}

function adicionarMesesSeguro(data: Date, meses: number) {
  const dia = data.getUTCDate();
  const resultado = new Date(Date.UTC(data.getUTCFullYear(), data.getUTCMonth() + meses, 1));
  const ultimoDia = new Date(
    Date.UTC(resultado.getUTCFullYear(), resultado.getUTCMonth() + 1, 0)
  ).getUTCDate();
  resultado.setUTCDate(Math.min(dia, ultimoDia));
  return resultado;
}

function dividirCentavos(total: number, partes: number) {
  const base = Math.floor(total / partes);
  const resto = total - base * partes;
  return Array.from({ length: partes }, (_, indice) => base + (indice < resto ? 1 : 0));
}

export function parsePlanoPagamento(raw: unknown): PlanoPagamentoParte[] {
  let valor = raw;
  if (typeof raw === "string") {
    try {
      valor = JSON.parse(raw);
    } catch {
      throw new Error("Plano de pagamento inválido");
    }
  }
  const resultado = planoSchema.safeParse(valor);
  if (!resultado.success) throw new Error("Revise as condições de pagamento");
  return resultado.data;
}

export function expandirPlanoPagamento(
  valorTotal: number,
  partes: PlanoPagamentoParte[]
): ParcelaPlanejada[] {
  const total = centavos(valorTotal);
  if (total <= 0) throw new Error("Valor total inválido");

  const totais = partes.map((parte) =>
    parte.modo === "percentual"
      ? Math.round((total * parte.valor) / 100)
      : centavos(parte.valor)
  );
  const soma = totais.reduce((acumulado, valor) => acumulado + valor, 0);
  if (Math.abs(soma - total) > 1) {
    throw new Error("A soma das condições precisa ser igual ao valor total");
  }
  totais[totais.length - 1] += total - soma;

  return partes.flatMap((parte, indiceParte) => {
    const dataInicial = new Date(`${parte.primeiroVencimento}T12:00:00.000Z`);
    if (Number.isNaN(dataInicial.getTime())) throw new Error("Vencimento inválido");
    const valores = dividirCentavos(totais[indiceParte], parte.parcelas);
    return valores.map((valor, indice) => ({
      valor: valor / 100,
      formaPagamento: parte.formaPagamento,
      vencimento: adicionarMesesSeguro(dataInicial, indice),
      parcelaN: indice + 1,
      parcelaTotal: parte.parcelas,
    }));
  });
}

export function planoPadrao(
  formaPagamento: FormaPagamento,
  primeiroVencimento: string
): PlanoPagamentoParte[] {
  return [
    {
      modo: "percentual",
      valor: 100,
      formaPagamento,
      parcelas: 1,
      primeiroVencimento,
    },
  ];
}
