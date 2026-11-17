import { prisma } from "@/models/db/prisma";
import configCalculoSeed from "@/data/seeds/config-calculo-seed.json";
import ConfigCalculoClient from "./ConfigCalculoClient";
import type { RegraCalculoJson } from "@/models/calc/mergeRegraCalculo";
import { defaultRegraJson } from "@/models/calc/mergeRegraCalculo";

export default async function ConfigCalculoPage() {
  const empresa = await prisma.empresaConfig.findUnique({ where: { id: 1 } });
  const stored = empresa?.regraCalculo as RegraCalculoJson | null;
  const seed = {
    ...defaultRegraJson(),
    ...(configCalculoSeed as RegraCalculoJson),
    servicosPadrao: stored?.servicosPadrao || {
      instalacao: 1500,
      frete: 350,
      solda: 280,
    },
  } as RegraCalculoJson;

  const initial: RegraCalculoJson =
    stored && Array.isArray(stored.motorFaixas) && stored.motorFaixas.length > 0
      ? {
          ...seed,
          ...stored,
          servicosPadrao: stored.servicosPadrao || seed.servicosPadrao,
        }
      : seed;

  return <ConfigCalculoClient initial={initial} seed={seed} />;
}
