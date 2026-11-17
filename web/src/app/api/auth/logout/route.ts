import { NextRequest, NextResponse } from "next/server";
import { clearSessionCookie } from "@/lib/auth";
import { withApi } from "@/lib/apiError";

export const POST = withApi(async (req: NextRequest) => {
  await clearSessionCookie();
  return NextResponse.redirect(new URL("/entrar", req.url), 303);
});
