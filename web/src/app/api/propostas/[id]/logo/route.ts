import { NextResponse } from "next/server";
import { readSession } from "@/lib/auth";
import { withApi } from "@/lib/apiError";
import { saveUpload } from "@/models/services/upload";
import { definirLogoDocumento } from "@/models/services/documento/documentoService";
import { responderErroDocumento } from "@/models/services/pdf/proposta/resposta";

export const POST = withApi(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const session = await readSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await ctx.params;
  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Arquivo obrigatório" }, { status: 400 });
  }
  const ext = (file.name.split(".").pop() || "").toLowerCase();
  if (!["png", "jpg", "jpeg"].includes(ext)) {
    return NextResponse.json({ error: "Use PNG ou JPG no logo do PDF." }, { status: 400 });
  }
  try {
    const url = await saveUpload(file, "proposta");
    await definirLogoDocumento(id, url);
    return NextResponse.json({ url });
  } catch (erro) {
    const resposta = responderErroDocumento(erro);
    if (resposta) return resposta;
    if (erro instanceof Error && /Formato|3MB/.test(erro.message)) {
      return NextResponse.json({ error: erro.message }, { status: 400 });
    }
    throw erro;
  }
});

export const DELETE = withApi(async (_req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const session = await readSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await ctx.params;
  try {
    await definirLogoDocumento(id, "");
    return NextResponse.json({ url: "" });
  } catch (erro) {
    const resposta = responderErroDocumento(erro);
    if (resposta) return resposta;
    throw erro;
  }
});
