import { NextResponse } from "next/server";
import { prisma } from "@/models/db/prisma";
import { exigirAcessoApi } from "@/lib/permissao";
import { withApi } from "@/lib/apiError";
import { custosPadrao } from "@/models/calc/mergeRegraCalculo";

export const GET = withApi(async () => {
  const acesso = await exigirAcessoApi("Configurações");
  if (acesso instanceof NextResponse) return acesso;
  const e = await prisma.empresaConfig.findUnique({ where: { id: 1 } });
  return NextResponse.json(e);
});

export const PUT = withApi(async (req: Request) => {
  const acesso = await exigirAcessoApi("Configurações");
  if (acesso instanceof NextResponse) return acesso;
  const body = await req.json();

  if (body.onlyRegra && body.regraCalculo) {
    const e = await prisma.empresaConfig.update({
      where: { id: 1 },
      data: { regraCalculo: {
        ...body.regraCalculo,
        servicosPadrao: custosPadrao(body.regraCalculo.servicosPadrao),
      } },
    });
    return NextResponse.json(e);
  }

  const data: Record<string, unknown> = {};
  if (body.nome !== undefined) data.nome = body.nome;
  if (body.cnpj !== undefined) data.cnpj = body.cnpj;
  if (body.cnae !== undefined) data.cnae = body.cnae;
  if (body.endereco !== undefined) data.endereco = body.endereco;
  if (body.email !== undefined) data.email = body.email;
  if (body.telefone !== undefined) data.telefone = body.telefone;
  if (body.whatsapp !== undefined) data.whatsapp = body.whatsapp;
  if (body.cidadeEstado !== undefined) data.cidadeEstado = body.cidadeEstado;
  if (body.margemClientePct !== undefined) data.margemClientePct = Number(body.margemClientePct);
  if (body.margemParceiroPct !== undefined) data.margemParceiroPct = Number(body.margemParceiroPct);
  if (body.comissaoVendedorPct !== undefined)
    data.comissaoVendedorPct = Number(body.comissaoVendedorPct);
  if (body.impostoVendaPct !== undefined) data.impostoVendaPct = Number(body.impostoVendaPct);
  if (body.impostoServicoPct !== undefined) data.impostoServicoPct = Number(body.impostoServicoPct);
  if (body.prazoEntregaPadrao !== undefined) data.prazoEntregaPadrao = body.prazoEntregaPadrao;
  if (body.validadePropostaDias !== undefined)
    data.validadePropostaDias = Number(body.validadePropostaDias);
  if (body.descontoAVistaPct !== undefined) data.descontoAVistaPct = Number(body.descontoAVistaPct);
  if (body.regraCalculo !== undefined) data.regraCalculo = body.regraCalculo;
  if (body.logoUrl !== undefined) data.logoUrl = body.logoUrl;
  if (body.corPrimaria !== undefined) data.corPrimaria = body.corPrimaria;
  if (body.corDestaque !== undefined) data.corDestaque = body.corDestaque;

  const e = await prisma.empresaConfig.update({
    where: { id: 1 },
    data,
  });
  return NextResponse.json(e);
});
