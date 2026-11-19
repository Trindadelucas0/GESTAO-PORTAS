import { NextResponse } from "next/server";
import { exigirAcessoApi } from "@/lib/permissao";
import { prisma } from "@/models/db/prisma";
import { buildExcelBuffer } from "@/models/services/exportExcel";
import { withApi } from "@/lib/apiError";

export const GET = withApi(async () => {
  const acesso = await exigirAcessoApi("Orçamentos");
  if (acesso instanceof NextResponse) return acesso;
  const list = await prisma.proposta.findMany({ orderBy: { updatedAt: "desc" } });
  const rows = list.map((p) => ({
    Numero: p.numero,
    Cliente: p.clienteNome,
    Tipo: p.tipo,
    Status: p.status,
    Valor: p.valorFinal,
    Atualizado: p.updatedAt.toISOString(),
  }));
  const buf = buildExcelBuffer(rows, "Propostas");
  return new NextResponse(new Uint8Array(buf), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="propostas.xlsx"',
    },
  });
});
