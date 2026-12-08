import type { CalcConfig } from "@/models/calc/calcEngine";
import { buildDefaultConfig } from "@/models/calc/calcEngine";

/** Shape persistido em EmpresaConfig.regraCalculo (igual ao seed). */
export type RegraCalculoJson = {
  motorFaixas?: Array<{ de: number; ate: number; motor: string; motorId: string }>;
  eixoFaixas?: Array<{ de: number; ate: number; eixo: string }>;
  ajustesLarguraCm?: Record<string, Record<string, number>>;
  offsetEixoCm?: number;
  travaACada?: number;
  usarTravaLaminas?: boolean;
  larguraMaxEixo114mm?: number;
  alturaMaxPadraoM?: number;
  alturaMaxTesteiraM?: Record<string, number>;
  alturaTesteiraCm?: Record<string, number>;
  transpasseCm?: Record<string, number>;
  tuboAfastamento?: { qtdPorPorta?: number };
  abaMergulhoCm?: Record<string, number>;
  freteConfigCalculo?: { forma?: string; taxa?: number };
  servicosPadrao?: { custoFixo?: number; frete?: number; solda?: number };
  [key: string]: unknown;
};

export type OrigemCustoFixo = "padrao" | "manual";

export function custoFixoParaMedidas({
  status,
  custoFixoGravado,
  origem,
  custoFixoPadrao,
}: {
  status: unknown;
  custoFixoGravado: unknown;
  origem: unknown;
  custoFixoPadrao: unknown;
}): { custoFixo: number; origem: OrigemCustoFixo } {
  const padrao = valorOpcional(custoFixoPadrao) ?? buildDefaultConfig().custoFixo;
  const gravado = valorOpcional(custoFixoGravado);
  const finalizada = status === "aprovada" || status === "recusada";

  if (finalizada || origem === "manual") {
    return {
      custoFixo: gravado ?? padrao,
      origem: origem === "manual" ? "manual" : "padrao",
    };
  }

  return { custoFixo: padrao, origem: "padrao" };
}

export function valorOpcional(valor: unknown) {
  if (typeof valor !== "number" && (typeof valor !== "string" || !valor.trim())) return undefined;
  const numero = Number(valor);
  return Number.isFinite(numero) && numero >= 0 ? numero : undefined;
}

export function custosPadrao(servicos?: RegraCalculoJson["servicosPadrao"], base = buildDefaultConfig()) {
  return {
    custoFixo: valorOpcional(servicos?.custoFixo) ?? valorOpcional(servicos?.solda) ?? base.custoFixo,
    frete: valorOpcional(servicos?.frete) ?? base.frete,
  };
}

export function custosDasMedidas(m: Record<string, unknown>, instalacaoApurada?: unknown) {
  return {
    instalacao: valorOpcional(m.instalacaoR ?? m.instalacao) ?? valorOpcional(instalacaoApurada),
    frete: valorOpcional(m.freteR ?? m.frete),
    custoFixo: valorOpcional(m.custoFixoR ?? m.soldaR ?? m.solda),
  };
}

export function mergeRegraCalculo(
  base: CalcConfig,
  regra: RegraCalculoJson | null | undefined
): CalcConfig {
  if (!regra || typeof regra !== "object") return base;

  const altMax = (regra.alturaMaxTesteiraM || {}) as Record<string, number>;
  const altCm = (regra.alturaTesteiraCm || {}) as Record<string, number>;
  const trans = (regra.transpasseCm || {}) as Record<string, number>;
  const padraoAlt = regra.alturaMaxPadraoM ?? 7.5;

  let motorFaixas = base.motorFaixas;
  if (Array.isArray(regra.motorFaixas) && regra.motorFaixas.length > 0) {
    motorFaixas = regra.motorFaixas.map((f) => {
      const cap = Number(String(f.motorId).replace(/\D/g, "")) || 200;
      const fromBase = base.motorFaixas.find((m) => m.id === f.motorId);
      return {
        de: Number(f.de),
        ate: Number(f.ate),
        id: f.motorId,
        nome: f.motor?.startsWith("Motor") ? f.motor : `Motor ${f.motor}`,
        cap,
        altMax: altMax[String(cap)] ?? fromBase?.altMax ?? padraoAlt,
        altTesteiraCm: altCm[String(cap)] ?? fromBase?.altTesteiraCm ?? 32,
        transpasseCm: trans[String(cap)] ?? fromBase?.transpasseCm ?? 60,
      };
    });
  }

  let eixoFaixas = base.eixoFaixas;
  if (Array.isArray(regra.eixoFaixas) && regra.eixoFaixas.length > 0) {
    eixoFaixas = regra.eixoFaixas.map((f, i) => ({
      de: Number(f.de),
      ate: Number(f.ate),
      id: base.eixoFaixas[i]?.id || `eixo_${i}`,
      nome: f.eixo,
    }));
  }

  let ajustesLargura = base.ajustesLargura;
  if (regra.ajustesLarguraCm && typeof regra.ajustesLarguraCm === "object") {
    ajustesLargura = {};
    for (const [k, row] of Object.entries(regra.ajustesLarguraCm)) {
      ajustesLargura[k] = {};
      for (const [g, v] of Object.entries(row || {})) {
        ajustesLargura[k][Number(g)] = Number(v);
      }
    }
  }

  return {
    ...base,
    motorFaixas,
    eixoFaixas,
    ajustesLargura,
    offsetEixoCm: regra.offsetEixoCm ?? base.offsetEixoCm,
    travaACada: regra.travaACada ?? base.travaACada,
    usarTravaLaminas: regra.usarTravaLaminas ?? base.usarTravaLaminas,
    larguraMaxEixo114: regra.larguraMaxEixo114mm ?? base.larguraMaxEixo114,
    qtdTubo: regra.tuboAfastamento?.qtdPorPorta ?? base.qtdTubo,
    ...custosPadrao(regra.servicosPadrao, base),
  };
}

export function regraFromConfig(config: CalcConfig, extra?: RegraCalculoJson): RegraCalculoJson {
  return {
    motorBase: "area",
    motorFaixas: config.motorFaixas.map((f) => ({
      de: f.de,
      ate: f.ate,
      motor: f.nome.replace(/^Motor\s+/, ""),
      motorId: f.id,
    })),
    eixoBase: "area",
    eixoFaixas: config.eixoFaixas.map((f) => ({
      de: f.de,
      ate: f.ate,
      eixo: f.nome,
    })),
    ajustesLarguraCm: Object.fromEntries(
      Object.entries(config.ajustesLargura).map(([k, row]) => [
        k,
        Object.fromEntries(Object.entries(row).map(([g, v]) => [String(g), v])),
      ])
    ),
    offsetEixoCm: config.offsetEixoCm,
    travaACada: config.travaACada,
    usarTravaLaminas: config.usarTravaLaminas,
    larguraMaxEixo114mm: config.larguraMaxEixo114,
    tuboAfastamento: { qtdPorPorta: config.qtdTubo },
    servicosPadrao: {
      frete: config.frete,
      custoFixo: config.custoFixo,
    },
    alturaMaxTesteiraM: Object.fromEntries(
      config.motorFaixas.map((f) => [String(f.cap), f.altMax])
    ),
    alturaTesteiraCm: Object.fromEntries(
      config.motorFaixas.map((f) => [String(f.cap), f.altTesteiraCm])
    ),
    transpasseCm: Object.fromEntries(
      config.motorFaixas.map((f) => [String(f.cap), f.transpasseCm])
    ),
    ...extra,
  };
}

export function defaultRegraJson(): RegraCalculoJson {
  return regraFromConfig(buildDefaultConfig());
}
