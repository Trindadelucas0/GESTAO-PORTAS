import { NextResponse } from "next/server";
import { exigirAcessoApi } from "@/lib/permissao";
import { isValidCnpj, onlyDigits } from "@/lib/documento";
import { BrasilApiError, fetchCnpj } from "@/models/services/brasilApi";
import { withApi } from "@/lib/apiError";

export const GET = withApi(async (req: Request) => {
  const acesso = await exigirAcessoApi(["Cadastros", "Configurações"]);
  if (acesso instanceof NextResponse) return acesso;

  const { searchParams } = new URL(req.url);
  const cnpj = onlyDigits(searchParams.get("cnpj") || "");

  if (cnpj.length !== 14) {
    return NextResponse.json({ error: "CNPJ deve ter 14 dígitos" }, { status: 400 });
  }
  if (!isValidCnpj(cnpj)) {
    return NextResponse.json({ error: "CNPJ inválido" }, { status: 400 });
  }

  try {
    const data = await fetchCnpj(cnpj, req.signal);
    return NextResponse.json(data);
  } catch (err) {
    if (err instanceof BrasilApiError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    if (err instanceof Error && err.name === "AbortError") {
      return NextResponse.json({ error: "Consulta cancelada" }, { status: 499 });
    }
    return NextResponse.json({ error: "Falha ao consultar CNPJ" }, { status: 502 });
  }
});
