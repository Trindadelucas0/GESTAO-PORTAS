import { prisma } from "@/models/db/prisma";
import configCalculoSeed from "@/data/seeds/config-calculo-seed.json";
import ConfigCalculoClient from "./ConfigCalculoClient";
import type { RegraCalculoJson } from "@/models/calc/mergeRegraCalculo";
import { custosPadrao, defaultRegraJson } from "@/models/calc/mergeRegraCalculo";

export default async function ConfigCalculoPage() {
  const empresa = await prisma.empresaConfig.findUnique({ where: { id: 1 } });
  const stored = empresa?.regraCalculo as RegraCalculoJson | null;
  const seed = {
    ...defaultRegraJson(),
    ...(configCalculoSeed as RegraCalculoJson),
    servicosPadrao: custosPadrao(stored?.servicosPadrao),
  } as RegraCalculoJson;

  const initial: RegraCalculoJson = {
    ...seed,
    ...(stored && Array.isArray(stored.motorFaixas) && stored.motorFaixas.length > 0 ? stored : {}),
    servicosPadrao: seed.servicosPadrao,
  };

  return <ConfigCalculoClient initial={initial} seed={seed} />;
}
