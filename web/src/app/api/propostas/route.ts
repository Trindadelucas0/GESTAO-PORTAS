import { NextResponse } from "next/server";
import { prisma } from "@/models/db/prisma";
import { exigirAcessoApi } from "@/lib/permissao";
import { withApi } from "@/lib/apiError";
import { custosDasMedidas, custosPadrao, type RegraCalculoJson } from "@/models/calc/mergeRegraCalculo";

export const GET = withApi(async () => {
  const acesso = await exigirAcessoApi("Orçamentos");
  if (acesso instanceof NextResponse) return acesso;
  const list = await prisma.proposta.findMany({ orderBy: { updatedAt: "desc" } });
  return NextResponse.json(list);
});

export const POST = withApi(async (req: Request) => {
  const acesso = await exigirAcessoApi("Orçamentos");
  if (acesso instanceof NextResponse) return acesso;
  const session = acesso;
  const body = await req.json();
  let clienteId = body.clienteId ? String(body.clienteId) : undefined;
  let clienteNome = String(body.clienteNome || "").trim();

  if (!clienteId && clienteNome) {
    const created = await prisma.cliente.create({
      data: {
        nome: clienteNome,
        telefone: body.telefone || "",
        cidade: body.cidade || "",
        userId: session.id,
      },
    });
    clienteId = created.id;
  } else if (clienteId && !clienteNome) {
    const c = await prisma.cliente.findUnique({ where: { id: clienteId } });
    clienteNome = c?.nome || "";
  }

  const tipo = body.tipo || "peca_completa";
  const dados = body.dados && typeof body.dados === "object" && !Array.isArray(body.dados)
    ? body.dados
    : {};
  if (tipo !== "materiais" && tipo !== "servicos") {
    const empresa = await prisma.empresaConfig.findUnique({ where: { id: 1 }, select: { regraCalculo: true } });
    const regra = empresa?.regraCalculo as RegraCalculoJson | undefined;
    const padrao = custosPadrao(regra?.servicosPadrao);
    const medidas = dados.medidas || {};
    const custos = custosDasMedidas(medidas);
    dados.medidas = {
      ...medidas,
      custoFixoR: padrao.custoFixo,
      custoFixoOrigem: "padrao",
      freteR: custos.frete ?? padrao.frete,
      instalacaoR: custos.instalacao ?? 0,
    };
  }

  const proposta = await prisma.proposta.create({
    data: {
      tipo,
      clienteId,
      clienteNome,
      userId: session.id,
      dados,
      status: "rascunho",
    },
  });
  return NextResponse.json(proposta);
});
