import { NextResponse } from "next/server";
import { prisma } from "@/models/db/prisma";
import { readSession } from "@/lib/auth";
import { apurarPorta } from "@/models/services/propostaService";
import { withApi } from "@/lib/apiError";

function laminaIdFromLabel(label: string) {
  const l = label.toLowerCase();
  if (l.includes("trans")) {
    if (l.includes("20")) return "lamina_trans_20";
    if (l.includes("24")) return "lamina_trans_24";
    return "lamina_trans_22";
  }
  if (l.includes("20")) return "lamina_lisa_20";
  if (l.includes("24")) return "lamina_lisa_24";
  return "lamina_lisa_22";
}

function tuboIdFromLabel(label: string) {
  if (label.includes("40x60")) return "tubo_40x60";
  if (label.includes("40x80")) return "tubo_40x80";
  return "tubo_40x40";
}

export const POST = withApi(async (
  _req: Request,
  ctx: { params: Promise<{ id: string }> }
) => {
  const session = await readSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await ctx.params;
  const p = await prisma.proposta.findUnique({ where: { id } });
  if (!p) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const dados = (p.dados || {}) as {
    medidas?: Record<string, unknown>;
    acabamento?: Record<string, unknown>;
  };
  const m = dados.medidas || {};
  const a = dados.acabamento || {};

  const result = await apurarPorta(
    {
      largura: Number(m.larguraVaoM ?? m.largura) || 3.5,
      altura: Number(m.alturaVaoM ?? m.altura) || 2.8,
      guia: Number(m.guiaCm ?? m.guia) || 7,
      tipoInstalacao: String(m.tipoInstalacao || "atras_vao"),
      laminaId: laminaIdFromLabel(String(m.lamina || "Chapa 22")),
      tuboId: tuboIdFromLabel(String(m.tubo || "")),
      motorId: String(m.motorId || "ac_200"),
      acabamento: String(a.acabamento || "galvanizada"),
      usarTravaLaminas: a.travaLaminas !== false,
      usarSoleira: a.soleira !== false,
      usarFitaPVC: a.fitaPvc !== false,
      usarBorracha: a.borrachaSoleira !== false,
      usarCentral: a.central220v !== false,
    },
    {
      instalacao: Number(m.instalacaoR ?? m.instalacao) || 1500,
      frete: Number(m.freteR ?? m.frete) || 350,
      solda: Number(m.soldaR ?? m.solda) || 280,
    }
  );

  const updated = await prisma.proposta.update({
    where: { id },
    data: {
      calcSnapshot: result,
      valorFinal: result.valorFinal,
      status: "pronta",
    },
  });

  return NextResponse.json({ ok: true, proposta: updated, calc: result });
});
