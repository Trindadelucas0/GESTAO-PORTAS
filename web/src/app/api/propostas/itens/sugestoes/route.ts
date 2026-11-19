import { NextResponse } from "next/server";
import { exigirAcessoApi } from "@/lib/permissao";
import { withApi } from "@/lib/apiError";
import { sugestoesDeItens } from "@/models/services/documento/documentoService";

export const GET = withApi(async (req: Request) => {
  const acesso = await exigirAcessoApi("Orçamentos");
  if (acesso instanceof NextResponse) return acesso;
  const busca = new URL(req.url).searchParams.get("q") || "";
  return NextResponse.json(await sugestoesDeItens(busca));
});
