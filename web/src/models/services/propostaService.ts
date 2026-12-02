import { prisma } from "@/models/db/prisma";
import type { Prisma } from "@prisma/client";
import {
  buildDefaultConfig,
  calcularPorta,
  type MaterialItem,
  type MotorItem,
  type OrcInput,
} from "@/models/calc/calcEngine";
import { mergeRegraCalculo, type RegraCalculoJson } from "@/models/calc/mergeRegraCalculo";

export async function loadCatalog(db: Prisma.TransactionClient = prisma) {
  const [materiais, motores, empresa] = await Promise.all([
    db.material.findMany(),
    db.motor.findMany(),
    db.empresaConfig.findUnique({ where: { id: 1 } }),
  ]);
  return { materiais, motores, empresa };
}

export function configFromEmpresa(
  empresa: {
    margemClientePct: number;
    margemParceiroPct: number;
    comissaoVendedorPct: number;
    impostoVendaPct: number;
    impostoServicoPct: number;
    regraCalculo: unknown;
  } | null,
  servicos?: { instalacao?: number; frete?: number; custoFixo?: number }
) {
  const regra = (empresa?.regraCalculo || null) as RegraCalculoJson | null;

  const base = buildDefaultConfig({
    margem: empresa?.margemClientePct ?? 25,
    margemParceiro: empresa?.margemParceiroPct ?? 25,
    comissaoPadrao: empresa?.comissaoVendedorPct ?? 5,
    impostoVenda: empresa?.impostoVendaPct ?? 8,
    impostoServico: empresa?.impostoServicoPct ?? 6,
  });

  const config = mergeRegraCalculo(base, regra);
  return {
    ...config,
    instalacao: servicos?.instalacao ?? config.instalacao,
    frete: servicos?.frete ?? config.frete,
    custoFixo: servicos?.custoFixo ?? config.custoFixo,
  };
}

export async function apurarPorta(
  orc: OrcInput,
  servicos?: { instalacao?: number; frete?: number; custoFixo?: number },
  db: Prisma.TransactionClient = prisma,
) {
  const { materiais, motores, empresa } = await loadCatalog(db);
  const config = configFromEmpresa(empresa, servicos);
  return calcularPorta(
    orc,
    config,
    materiais as MaterialItem[],
    motores as MotorItem[]
  );
}
