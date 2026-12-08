import { z } from "zod";
import { ErroDocumento } from "./erros";
import { calcularTotaisDocumento } from "./totais";

const vazio = z.union([z.string(), z.null()]).optional();

export const itemDocumentoSchema = z.object({
  descricao: z.string().trim().min(1, "Descreva o item").max(500),
  detalhe: z.string().trim().max(1000).optional().nullable(),
  unidade: z.string().trim().max(12).optional().nullable(),
  quantidade: z.coerce.number().positive("Quantidade deve ser maior que zero").max(1_000_000),
  valorUnitario: z.coerce.number().min(0).max(1_000_000_000),
  custoUnitario: z.coerce.number().min(0).max(1_000_000_000).nullable().optional(),
  materialId: z.string().trim().min(1).max(128).nullable().optional(),
});

export const documentoSchema = z.object({
  clienteId: z.string().trim().min(1).nullable().optional(),
  clienteNome: z.string().trim().max(200).optional().nullable(),
  clienteDocumento: z.string().trim().max(40).optional().nullable(),
  clienteEmail: vazio,
  clienteTelefone: z.string().trim().max(40).optional().nullable(),
  clienteEndereco: z.string().trim().max(400).optional().nullable(),
  titulo: z.string().trim().min(3, "Informe o título (mínimo 3 letras)").max(200),
  introducao: z.string().trim().max(3000).optional().nullable(),
  escopo: z.string().trim().max(8000).optional().nullable(),
  condicoesPagamento: z.string().trim().max(2000).optional().nullable(),
  prazoExecucao: z.string().trim().max(200).optional().nullable(),
  observacoes: z.string().trim().max(3000).optional().nullable(),
  validadeDias: z.coerce.number().int().min(1).max(365),
  descontoTipo: z.enum(["FIXO", "PERCENTUAL"]).nullable().optional(),
  descontoValor: z.coerce.number().min(0).max(1_000_000_000).optional().nullable(),
  corTema: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Cor inválida"),
  itens: z.array(itemDocumentoSchema).min(1, "Inclua pelo menos um item").max(80),
}).superRefine((dados, contexto) => {
  const valor = Number(dados.descontoValor) || 0;
  if (dados.descontoTipo === "PERCENTUAL" && valor > 100) {
    contexto.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["descontoValor"],
      message: "O desconto percentual deve ser de no máximo 100%.",
    });
  }

  if (dados.descontoTipo === "FIXO") {
    const subtotal = calcularTotaisDocumento(dados.itens, null, 0).subtotal;
    if (valor > subtotal) {
      contexto.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["descontoValor"],
        message: "O desconto não pode ser maior que o subtotal.",
      });
    }
  }
});

export const situacaoSchema = z.object({
  situacao: z.enum(["rascunho", "enviado", "aprovada", "recusada", "expirada"]),
  motivo: z.string().trim().max(1000).optional(),
});

export type DadosDocumento = z.infer<typeof documentoSchema>;

export function emailOuVazio(valor: string | null | undefined): string {
  const texto = String(valor ?? "").trim();
  if (!texto) return "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(texto)) {
    throw new ErroDocumento("E-mail inválido.");
  }
  return texto;
}
