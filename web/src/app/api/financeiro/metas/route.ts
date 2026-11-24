import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/models/db/prisma";
import { exigirAcessoApi } from "@/lib/permissao";
import { withApi } from "@/lib/apiError";
import { buildMetasDashboard, inclusiveEnd } from "@/models/services/metasDashboard";

const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const createMetaSchema = z
  .object({
    titulo: z.string().trim().min(1).max(200),
    periodo: z.string().trim().max(80).default(""),
    valorMeta: z.coerce.number().finite().positive().max(1_000_000_000_000),
    inicio: z.string().regex(datePattern),
    fim: z.string().regex(datePattern),
  })
  .refine((value) => new Date(value.fim).getTime() >= new Date(value.inicio).getTime(), {
    message: "A data final deve ser igual ou posterior à inicial.",
    path: ["fim"],
  });

export const GET = withApi(async (req: Request) => {
  const acesso = await exigirAcessoApi("Financeiro");
  if (acesso instanceof NextResponse) return acesso;

  const selectedId = new URL(req.url).searchParams.get("metaId");
  const metas = await prisma.metaFinanceira.findMany({ orderBy: { inicio: "desc" } });
  if (selectedId && !metas.some((meta) => meta.id === selectedId)) {
    return NextResponse.json({ error: "Meta não encontrada." }, { status: 404 });
  }

  const minStart = metas.reduce<Date | null>(
    (current, meta) => (!current || meta.inicio < current ? meta.inicio : current),
    null,
  );
  const maxEnd = metas.reduce<Date | null>(
    (current, meta) => (!current || meta.fim > current ? meta.fim : current),
    null,
  );
  const vendas =
    minStart && maxEnd
      ? await prisma.venda.findMany({
          where: { createdAt: { gte: minStart, lte: inclusiveEnd(maxEnd) } },
          select: { createdAt: true, valor: true },
        })
      : [];

  return NextResponse.json(buildMetasDashboard(metas, vendas, selectedId));
});

export const POST = withApi(async (req: Request) => {
  const acesso = await exigirAcessoApi("Financeiro");
  if (acesso instanceof NextResponse) return acesso;

  const parsed = createMetaSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Dados da meta inválidos." },
      { status: 400 },
    );
  }

  const meta = await prisma.metaFinanceira.create({
    data: {
      titulo: parsed.data.titulo,
      periodo: parsed.data.periodo,
      valorMeta: parsed.data.valorMeta,
      tipo: "vendas",
      inicio: new Date(parsed.data.inicio),
      fim: new Date(parsed.data.fim),
    },
  });
  return NextResponse.json(meta, { status: 201 });
});
