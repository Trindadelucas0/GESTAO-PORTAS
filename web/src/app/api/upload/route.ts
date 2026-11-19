import { NextResponse } from "next/server";
import { exigirAcessoApi } from "@/lib/permissao";
import { prisma } from "@/models/db/prisma";
import { saveUpload } from "@/models/services/upload";
import { withApi } from "@/lib/apiError";

export const POST = withApi(async (req: Request) => {
  const form = await req.formData();
  const file = form.get("file");
  const clienteId = String(form.get("clienteId") || "");
  const empresa = form.get("empresa") === "1";
  const acesso = await exigirAcessoApi(empresa ? "Configurações" : ["Orçamentos", "Cadastros"]);
  if (acesso instanceof NextResponse) return acesso;

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Arquivo obrigatório" }, { status: 400 });
  }

  try {
    const url = await saveUpload(file, empresa ? "empresa" : "cliente");
    if (empresa) {
      await prisma.empresaConfig.update({ where: { id: 1 }, data: { logoUrl: url } });
    } else if (clienteId) {
      await prisma.cliente.update({ where: { id: clienteId }, data: { logoUrl: url } });
    }
    return NextResponse.json({ url });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Falha no upload" }, { status: 400 });
  }
});
