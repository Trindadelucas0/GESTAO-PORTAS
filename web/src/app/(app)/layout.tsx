import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { AuthConfigError, clearSessionCookie, readSession } from "@/lib/auth";
import { abasEfetivas, rotaPermitida } from "@/lib/abas";
import { prisma } from "@/models/db/prisma";
import { AppShell } from "@/components/AppShell";
import { DEFAULT_COMPANY_LOGO_SRC, DEFAULT_COMPANY_NAME } from "@/lib/branding";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  let session;
  try {
    session = await readSession();
  } catch (erro) {
    if (erro instanceof AuthConfigError) {
      return (
        <main style={{ maxWidth: 560, margin: "48px auto", padding: 24 }}>
          <h1>Configuração incompleta</h1>
          <p>{erro.message}</p>
        </main>
      );
    }
    throw erro;
  }
  if (!session) redirect("/entrar");

  const [user, company] = await Promise.all([
    prisma.user.findUnique({
      where: { id: session.id },
      select: { name: true, abas: true },
    }),
    prisma.empresaConfig.findUnique({
      where: { id: 1 },
      select: { nome: true, logoUrl: true },
    }),
  ]);
  if (!user) {
    await clearSessionCookie();
    redirect("/entrar");
  }

  const abas = abasEfetivas(user.abas);
  const pathname = (await headers()).get("x-pathname") || "";
  const bloqueado = pathname.length > 0 && !rotaPermitida(pathname, abas);

  return (
    <AppShell
      userName={user.name}
      abas={abas}
      companyName={company?.nome?.trim() || DEFAULT_COMPANY_NAME}
      companyLogoUrl={company?.logoUrl?.trim() || DEFAULT_COMPANY_LOGO_SRC}
    >
      {bloqueado ? (
        <div>
          <h2 style={{ marginTop: 0 }}>Sem acesso a este módulo</h2>
          <p>Sua conta não tem esta aba liberada. Escolha outro item do menu ou peça a um administrador.</p>
        </div>
      ) : (
        children
      )}
    </AppShell>
  );
}
