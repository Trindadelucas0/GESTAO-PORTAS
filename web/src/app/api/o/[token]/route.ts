import { NextResponse } from "next/server";
import { loadPublicOrcamento } from "@/models/services/publicOrcamento";
import { withApi } from "@/lib/apiError";

export const GET = withApi(async (_: Request, ctx: { params: Promise<{ token: string }> }) => {
  const { token } = await ctx.params;
  const { statusCode, body } = await loadPublicOrcamento(token);
  return NextResponse.json(body, { status: statusCode });
});
