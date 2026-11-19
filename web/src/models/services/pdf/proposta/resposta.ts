import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { ErroDocumento } from "@/models/services/documento/erros";

export function respostaPdf(pdf: Buffer, filename: string, download: boolean) {
  return new NextResponse(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `${download ? "attachment" : "inline"}; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}

export function responderErroDocumento(erro: unknown): NextResponse | null {
  if (erro instanceof ErroDocumento) {
    return NextResponse.json({ error: erro.message }, { status: erro.status });
  }
  if (erro instanceof ZodError) {
    return NextResponse.json({ error: erro.issues[0]?.message || "Dados inválidos" }, { status: 400 });
  }
  return null;
}
