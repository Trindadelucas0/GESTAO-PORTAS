import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/models/db/prisma";
import { exigirAcessoApi, exigirPermissao } from "@/lib/permissao";
import { apurarPorta } from "@/models/services/propostaService";
import { custosDasMedidas, valorOpcional } from "@/models/calc/mergeRegraCalculo";
import { EntradaApuracaoInvalida, quantidadePortas, tuboIdFromLabel } from "@/models/calc/calcEngine";
import { withApi } from "@/lib/apiError";

function laminaIdFromLabel(label: string) {
  const l = label.toLowerCase();
  if (l.includes("trans")) {
    if (l.includes("20")) return "lamina_trans_20";
    if (l.includes("24")) return "lamina_trans_24";
    return "lamina_trans_22";
  }
  if (l.includes("20")) return "lamina_lisa_20";
  if (l.includes("24")) return "lamina_lisa_24";
  return "lamina_lisa_22";
}

const entrada = z.object({
  confirmarEnviada: z.boolean().optional(),
  extras: z.object({
    travaLaminas: z.boolean().optional(),
    soleira: z.boolean().optional(),
    fitaPvc: z.boolean().optional(),
    borrachaSoleira: z.boolean().optional(),
    central220v: z.boolean().optional(),
  }).strict().refine((extras) => Object.keys(extras).length > 0).optional(),
  custos: z.array(z.object({
    tipo: z.enum(["material", "motor"]),
    id: z.string().min(1).max(128),
    valor: z.number().finite().positive(),
  })).max(20).optional(),
});

class ApuracaoAlterada extends Error {}

export const POST = withApi(async (
  req: Request,
  ctx: { params: Promise<{ id: string }> }
) => {
  const acesso = await exigirAcessoApi("Orçamentos");
  if (acesso instanceof NextResponse) return acesso;
  const texto = await req.text();
  const body = entrada.safeParse(texto ? await new Response(texto).json().catch(() => null) : {});
  if (!body.success) {
    return NextResponse.json({ error: "Dados de cálculo inválidos." }, { status: 400 });
  }
  const custos = body.data.custos ?? [];
  const configuracoes = await exigirPermissao("Configurações");
  if (custos.length && !configuracoes.ok) {
    return NextResponse.json({ error: configuracoes.error }, { status: configuracoes.status });
  }
  const { id } = await ctx.params;
  try {
    return await prisma.$transaction(async (db) => {
      const p = await db.proposta.findUnique({ where: { id } });
      if (!p) return NextResponse.json({ error: "Proposta não encontrada." }, { status: 404 });
      if (!["rascunho", "pronta", "enviado"].includes(p.status)) {
        return NextResponse.json({ error: "A situação da proposta impede o recálculo." }, { status: 409 });
      }
      const enviada = p.status === "enviado" || Boolean(p.enviadoEm);
      if (enviada && !body.data.confirmarEnviada) {
        return NextResponse.json({ error: "Confirme o recálculo da proposta enviada." }, { status: 409 });
      }

      const dados = (p.dados || {}) as {
        medidas?: Record<string, unknown>;
        acabamento?: Record<string, unknown>;
      };
      const m = dados.medidas || {};
      const a = dados.acabamento || {};
      const acabamento = { ...a, ...body.data.extras };
      const snapshot = p.calcSnapshot as { custoInstalacao?: unknown } | null;
      const custosMedidas = custosDasMedidas(m, snapshot?.custoInstalacao);
      const { soldaR, solda, ...medidas } = m;
      const temSoldaLegada = soldaR !== undefined || solda !== undefined;
      const dadosAtualizados = body.data.extras || temSoldaLegada
        ? {
            ...dados,
            ...(body.data.extras ? { acabamento } : {}),
            ...(temSoldaLegada ? { medidas: {
              ...medidas,
              ...(custosMedidas.custoFixo !== undefined ? { custoFixoR: custosMedidas.custoFixo } : {}),
            } } : {}),
          }
        : undefined;
      const largura = valorOpcional(m.larguraVaoM ?? m.largura);
      const altura = valorOpcional(m.alturaVaoM ?? m.altura);
      if (!largura || !altura) {
        return NextResponse.json({ error: "Preencha a largura e a altura do vão em Medidas." }, { status: 400 });
      }

      const calcular = () => apurarPorta(
        {
          largura,
          altura,
          qtdPortas: quantidadePortas(m.qtdPortas),
          guia: Number(m.guiaCm ?? m.guia) || 7,
          tipoInstalacao: String(m.tipoInstalacao || "atras_vao"),
          laminaId: laminaIdFromLabel(String(m.lamina || "Chapa 22")),
          tuboId: tuboIdFromLabel(String(m.tubo || "")),
          acabamento: String(a.acabamento || "galvanizada"),
          usarTravaLaminas: acabamento.travaLaminas !== false,
          usarSoleira: acabamento.soleira !== false,
          usarFitaPVC: acabamento.fitaPvc !== false,
          usarBorracha: acabamento.borrachaSoleira !== false,
          usarCentral: acabamento.central220v !== false,
        },
        custosMedidas,
        db,
      );

      let result = await calcular();
      const pendentes = result.custosPendentes;
      if (pendentes.length || custos.length) {
        const valores = new Map(custos.map(({ tipo, id, valor }) => [`${tipo}:${id}`, valor]));
        if (
          custos.length !== pendentes.length || valores.size !== custos.length ||
          pendentes.some((item) => !valores.has(`${item.tipo}:${item.id}`))
        ) {
          return NextResponse.json({
            error: pendentes.length ? "Informe o custo dos itens pendentes." : "Os custos já foram atualizados. Recalcule.",
            custosPendentes: pendentes,
            podeCadastrarCustos: configuracoes.ok,
          }, { status: pendentes.length ? 422 : 409 });
        }
        for (const item of pendentes) {
          const custo = valores.get(`${item.tipo}:${item.id}`)!;
          if (item.tipo === "motor") {
            await db.motor.upsert({
              where: { id: item.id },
              update: { custo },
              create: { id: item.id, nome: item.nome, tipo: item.id.startsWith("nobreak") ? "Nobreak" : "AC", cap: item.capacidade!, custo },
            });
          } else {
            await db.material.upsert({
              where: { id: item.id },
              update: { custo },
              create: { id: item.id, nome: item.nome, categoria: item.categoria, unidade: item.unidade, custo },
            });
          }
        }
        result = await calcular();
        if (result.custosPendentes.length) throw new ApuracaoAlterada();
      }

      const updated = await db.proposta.update({
        where: { id },
        data: {
          ...(dadosAtualizados ? { dados: dadosAtualizados as Prisma.InputJsonValue } : {}),
          calcSnapshot: result,
          valorFinal: result.valorFinal,
          status: p.status === "rascunho" ? "pronta" : p.status,
        },
      });

      return NextResponse.json({ ok: true, proposta: updated, calc: result });
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  } catch (err) {
    if (err instanceof EntradaApuracaoInvalida) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    if (err instanceof ApuracaoAlterada ||
        (err instanceof Prisma.PrismaClientKnownRequestError && ["P2002", "P2034"].includes(err.code))) {
      return NextResponse.json({ error: "Os dados mudaram durante o cálculo. Recalcule novamente." }, { status: 409 });
    }
    throw err;
  }
});
