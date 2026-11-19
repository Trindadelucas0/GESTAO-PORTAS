import { NextResponse } from "next/server";
import { prisma } from "@/models/db/prisma";
import { readSession } from "@/lib/auth";
import { withApi } from "@/lib/apiError";

function calcInss(salario: number) {
  if (salario <= 1518) return salario * 0.075;
  if (salario <= 2793.88) return salario * 0.09;
  if (salario <= 4190.83) return salario * 0.12;
  return Math.min(salario, 8157.41) * 0.14;
}

function calcIrrf(base: number) {
  if (base <= 2428.8) return 0;
  if (base <= 2826.65) return base * 0.075 - 182.16;
  if (base <= 3751.05) return base * 0.15 - 394.16;
  if (base <= 4664.68) return base * 0.225 - 675.49;
  return base * 0.275 - 908.73;
}

export const GET = withApi(async () => {
  const session = await readSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const [funcionarios, faltas, ferias, folhas, calendario] = await Promise.all([
    prisma.funcionario.findMany({ orderBy: { createdAt: "desc" } }),
    prisma.faltaRh.findMany({ orderBy: { data: "desc" }, take: 100 }),
    prisma.feriasRh.findMany({ orderBy: { inicio: "desc" }, take: 100 }),
    prisma.folhaPagamento.findMany({ orderBy: { createdAt: "desc" }, take: 24 }),
    prisma.calendarioRh.findMany({ orderBy: { data: "asc" }, take: 100 }),
  ]);
  return NextResponse.json({ funcionarios, faltas, ferias, folhas, calendario });
});

export const POST = withApi(async (req: Request) => {
  const session = await readSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json();

  if (body.action === "funcionario") {
    if (body.id) {
      const f = await prisma.funcionario.update({
        where: { id: String(body.id) },
        data: {
          nome: String(body.nome || ""),
          cargo: String(body.cargo || ""),
          salario: Number(body.salario) || 0,
          status: String(body.status || "ativo"),
          dados: body.dados || {},
        },
      });
      return NextResponse.json(f);
    }
    const f = await prisma.funcionario.create({
      data: {
        nome: String(body.nome || ""),
        cargo: String(body.cargo || ""),
        salario: Number(body.salario) || 0,
        dados: body.dados || {},
      },
    });
    return NextResponse.json(f);
  }

  if (body.action === "delete_funcionario") {
    await prisma.funcionario.delete({ where: { id: String(body.id) } });
    return NextResponse.json({ ok: true });
  }

  if (body.action === "falta") {
    const f = await prisma.faltaRh.create({
      data: {
        funcionarioId: String(body.funcionarioId),
        data: new Date(String(body.data)),
        tipo: String(body.tipo || ""),
        horas: Number(body.horas) || 0,
        descricao: String(body.descricao || ""),
      },
    });
    return NextResponse.json(f);
  }

  if (body.action === "delete_falta") {
    await prisma.faltaRh.delete({ where: { id: String(body.id) } });
    return NextResponse.json({ ok: true });
  }

  if (body.action === "ferias") {
    const f = await prisma.feriasRh.create({
      data: {
        funcionarioId: String(body.funcionarioId),
        inicio: new Date(String(body.inicio)),
        fim: new Date(String(body.fim)),
        status: String(body.status || "solicitada"),
        observacao: String(body.observacao || ""),
      },
    });
    return NextResponse.json(f);
  }

  if (body.action === "ferias_status") {
    const f = await prisma.feriasRh.update({
      where: { id: String(body.id) },
      data: { status: String(body.status || "aprovada") },
    });
    return NextResponse.json(f);
  }

  if (body.action === "calendario") {
    const e = await prisma.calendarioRh.create({
      data: {
        data: new Date(String(body.data)),
        titulo: String(body.titulo || ""),
        tipo: String(body.tipo || "evento"),
        observacao: String(body.observacao || ""),
      },
    });
    return NextResponse.json(e);
  }

  if (body.action === "delete_calendario") {
    await prisma.calendarioRh.delete({ where: { id: String(body.id) } });
    return NextResponse.json({ ok: true });
  }

  if (body.action === "folha") {
    const competencia = String(body.competencia || "");
    const tipo = String(body.tipo || "Mensal");
    if (!competencia) return NextResponse.json({ error: "Competência obrigatória" }, { status: 400 });
    const funcs = await prisma.funcionario.findMany({ where: { status: "ativo" } });
    const faltas = await prisma.faltaRh.findMany();
    const itens = funcs.map((f) => {
      const faltasFunc = faltas.filter((x) => x.funcionarioId === f.id && x.tipo.toLowerCase().includes("injustificada"));
      const descontoDia = faltasFunc.length * (f.salario / 30);
      const base = Math.max(0, f.salario - descontoDia);
      const inss = calcInss(base);
      const irrf = Math.max(0, calcIrrf(base - inss));
      const fgts = base * 0.08;
      return {
        funcionarioId: f.id,
        nome: f.nome,
        salario: f.salario,
        descontos: descontoDia,
        inss: Number(inss.toFixed(2)),
        irrf: Number(irrf.toFixed(2)),
        fgts: Number(fgts.toFixed(2)),
        liquido: Number((base - inss - irrf).toFixed(2)),
      };
    });
    const folha = await prisma.folhaPagamento.create({
      data: { competencia, tipo, status: "aberta", itens },
    });
    return NextResponse.json(folha);
  }

  if (body.action === "folha_fechar") {
    const folha = await prisma.folhaPagamento.update({
      where: { id: String(body.id) },
      data: { status: "fechada" },
    });
    return NextResponse.json(folha);
  }

  return NextResponse.json({ error: "action inválida" }, { status: 400 });
});
