import { prisma } from "@/models/db/prisma";
import {
  buildDefaultConfig,
  calcularPorta,
  type MaterialItem,
  type MotorItem,
  type OrcInput,
} from "@/models/calc/calcEngine";
import { mergeRegraCalculo, type RegraCalculoJson } from "@/models/calc/mergeRegraCalculo";

export async function loadCatalog() {
  const [materiais, motores, empresa] = await Promise.all([
    prisma.material.findMany(),
    prisma.motor.findMany(),
    prisma.empresaConfig.findUnique({ where: { id: 1 } }),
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
  servicos?: { instalacao?: number; frete?: number; solda?: number }
) {
  const regra = (empresa?.regraCalculo || null) as RegraCalculoJson | null;
  const servFromRegra = regra?.servicosPadrao;

  const base = buildDefaultConfig({
    margem: empresa?.margemClientePct ?? 25,
    margemParceiro: empresa?.margemParceiroPct ?? 25,
    comissaoPadrao: empresa?.comissaoVendedorPct ?? 5,
    impostoVenda: empresa?.impostoVendaPct ?? 8,
    impostoServico: empresa?.impostoServicoPct ?? 6,
    instalacao: servicos?.instalacao ?? servFromRegra?.instalacao ?? 1500,
    frete: servicos?.frete ?? servFromRegra?.frete ?? 350,
    solda: servicos?.solda ?? servFromRegra?.solda ?? 280,
  });

  return mergeRegraCalculo(base, regra);
}

export async function apurarPorta(
  orc: OrcInput,
  servicos?: { instalacao?: number; frete?: number; solda?: number }
) {
  const { materiais, motores, empresa } = await loadCatalog();
  const config = configFromEmpresa(empresa, servicos);
  return calcularPorta(
    orc,
    config,
    materiais as MaterialItem[],
    motores as MotorItem[]
  );
}
