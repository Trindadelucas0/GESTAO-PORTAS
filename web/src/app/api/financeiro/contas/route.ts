import { NextResponse } from "next/server";
import { prisma } from "@/models/db/prisma";
import { readSession } from "@/lib/auth";
import { withApi } from "@/lib/apiError";

export const GET = withApi(async () => {
  const session = await readSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const list = await prisma.contaFinanceira.findMany({ orderBy: { createdAt: "desc" }, take: 200 });
  return NextResponse.json(list);
});
