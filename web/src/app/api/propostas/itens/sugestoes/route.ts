import { NextResponse } from "next/server";
import { readSession } from "@/lib/auth";
import { withApi } from "@/lib/apiError";
import { sugestoesDeItens } from "@/models/services/documento/documentoService";

export const GET = withApi(async (req: Request) => {
  const session = await readSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const busca = new URL(req.url).searchParams.get("q") || "";
  return NextResponse.json(await sugestoesDeItens(busca));
});
