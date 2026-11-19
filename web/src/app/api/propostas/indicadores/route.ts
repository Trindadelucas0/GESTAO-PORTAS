import { NextResponse } from "next/server";
import { exigirAcessoApi } from "@/lib/permissao";
import { withApi } from "@/lib/apiError";
import { indicadoresDocumentos } from "@/models/services/documento/documentoService";

export const GET = withApi(async () => {
  const acesso = await exigirAcessoApi("Orçamentos");
  if (acesso instanceof NextResponse) return acesso;
  return NextResponse.json(await indicadoresDocumentos());
});
