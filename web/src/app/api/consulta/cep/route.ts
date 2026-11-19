import { NextResponse } from "next/server";
import { readSession } from "@/lib/auth";
import { isValidCep, onlyDigits } from "@/lib/documento";
import { BrasilApiError, fetchCep } from "@/models/services/brasilApi";
import { withApi } from "@/lib/apiError";

export const GET = withApi(async (req: Request) => {
  const session = await readSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const cep = onlyDigits(searchParams.get("cep") || "");

  if (!isValidCep(cep)) {
    return NextResponse.json({ error: "CEP deve ter 8 dígitos" }, { status: 400 });
  }

  try {
    const data = await fetchCep(cep, req.signal);
    return NextResponse.json(data);
  } catch (err) {
    if (err instanceof BrasilApiError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    if (err instanceof Error && err.name === "AbortError") {
      return NextResponse.json({ error: "Consulta cancelada" }, { status: 499 });
    }
    return NextResponse.json({ error: "Falha ao consultar CEP" }, { status: 502 });
  }
});
