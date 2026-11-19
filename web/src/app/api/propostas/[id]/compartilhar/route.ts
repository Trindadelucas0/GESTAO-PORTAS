import { NextResponse } from "next/server";
import { randomBytes } from "crypto";
import { readSession } from "@/lib/auth";
import { appUrl } from "@/lib/appUrl";
import { prisma } from "@/models/db/prisma";
import { withApi } from "@/lib/apiError";

function newShareToken() {
  return randomBytes(16).toString("hex");
}

export const POST = withApi(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const session = await readSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await ctx.params;
  const body = (await req.json().catch(() => ({}))) as { regenerar?: boolean };

  const p = await prisma.proposta.findUnique({ where: { id } });
  if (!p) return NextResponse.json({ error: "Não encontrada" }, { status: 404 });

  const empresa = await prisma.empresaConfig.findUnique({ where: { id: 1 } });
  const dias = Math.max(1, Number(empresa?.validadePropostaDias) || 30);

  const agora = new Date();
  const validoAte = new Date(agora);
  validoAte.setDate(validoAte.getDate() + dias);

  const token =
    body.regenerar || !p.shareToken ? newShareToken() : p.shareToken;

  const status =
    p.status === "rascunho" || p.status === "enviado" ? "enviado" : p.status;

  const updated = await prisma.proposta.update({
    where: { id },
    data: {
      shareToken: token,
      enviadoEm: agora,
      validoAte,
      status,
    },
  });

  return NextResponse.json({
    url: appUrl(`/o/${updated.shareToken}`),
    shareToken: updated.shareToken,
    enviadoEm: updated.enviadoEm,
    validoAte: updated.validoAte,
    status: updated.status,
    validadeDias: dias,
  });
});
