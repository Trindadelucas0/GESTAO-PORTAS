import { PrismaClient } from "@prisma/client";
import { PLANO_CONTAS_PADRAO } from "../src/lib/planoContas";
import bcrypt from "bcryptjs";
import catalogo from "../src/data/seeds/catalogo-dump.json";
import configGerais from "../src/data/seeds/config-gerais-seed.json";
import configCalculo from "../src/data/seeds/config-calculo-seed.json";
import { credenciaisAdmin } from "../scripts/loadEnv";

const prisma = new PrismaClient();

async function main() {
  const admin = credenciaisAdmin();
  if (admin.password.length < 8) {
    throw new Error("ADMIN_PASSWORD precisa ter pelo menos 8 caracteres.");
  }
  const passwordHash = await bcrypt.hash(admin.password, 10);

  await prisma.user.upsert({
    where: { email: admin.email },
    update: {},
    create: {
      name: admin.name,
      email: admin.email,
      passwordHash,
      perfil: "Admin",
    },
  });

  await prisma.empresaConfig.upsert({
    where: { id: 1 },
    update: {
      nome: "Gestão Portas",
      margemClientePct: configGerais.margens.clienteFinalPct,
      margemParceiroPct: configGerais.margens.parceiroPct,
      comissaoVendedorPct: configGerais.custos.comissaoVendedorPadraoPct,
      impostoVendaPct: configGerais.impostoVendaPct,
      impostoServicoPct: configGerais.impostoServicoPct,
      prazoEntregaPadrao: configGerais.prazos.prazoEntregaPadrao,
      validadePropostaDias: configGerais.prazos.validadePropostaDias,
      descontoAVistaPct: configGerais.prazos.descontoAVistaPct,
      condicoesPagamento: configGerais.prazos.condicoesPagamento,
      formasPagamento: configGerais.prazos.formasPagamentoAceitas,
      regraCalculo: configCalculo,
    },
    create: {
      id: 1,
      nome: "Gestão Portas",
      cnpj: configGerais.empresa.cnpj || "",
      whatsapp: configGerais.empresa.whatsapp || "",
      cidadeEstado: configGerais.empresa.cidadeEstado || "",
      endereco: "",
      email: "",
      telefone: "",
      corPrimaria: "#c45c26",
      corDestaque: "#2f5d50",
      margemClientePct: configGerais.margens.clienteFinalPct,
      margemParceiroPct: configGerais.margens.parceiroPct,
      comissaoVendedorPct: configGerais.custos.comissaoVendedorPadraoPct,
      impostoVendaPct: configGerais.impostoVendaPct,
      impostoServicoPct: configGerais.impostoServicoPct,
      prazoEntregaPadrao: configGerais.prazos.prazoEntregaPadrao,
      validadePropostaDias: configGerais.prazos.validadePropostaDias,
      descontoAVistaPct: configGerais.prazos.descontoAVistaPct,
      condicoesPagamento: configGerais.prazos.condicoesPagamento,
      formasPagamento: configGerais.prazos.formasPagamentoAceitas,
      regraCalculo: configCalculo,
    },
  });

  for (const m of catalogo.materiais) {
    // guia_7 zerada no dump — alinhar ao preço operacional da guia_6 (API golden)
    let custo = Number(m.custo) || 0;
    if (m.id === "guia_7" && custo === 0) {
      const g6 = catalogo.materiais.find((x) => x.id === "guia_6");
      custo = Number(g6?.custo) || 29.45;
    }
    await prisma.material.upsert({
      where: { id: m.id },
      update: {
        nome: m.nome,
        categoria: m.cat,
        unidade: m.unidade,
        custo,
      },
      create: {
        id: m.id,
        nome: m.nome,
        categoria: m.cat,
        unidade: m.unidade,
        custo,
      },
    });
  }

  for (const mot of catalogo.motores) {
    await prisma.motor.upsert({
      where: { id: mot.id },
      update: {
        nome: mot.nome,
        tipo: mot.tipo,
        cap: mot.cap,
        custo: mot.custo,
      },
      create: {
        id: mot.id,
        nome: mot.nome,
        tipo: mot.tipo,
        cap: mot.cap,
        custo: mot.custo,
      },
    });
  }

  const categorias = PLANO_CONTAS_PADRAO;
  for (const cat of categorias) {
    const existing = await prisma.categoriaFinanceira.findFirst({ where: { nome: cat.nome } });
    if (existing) {
      await prisma.categoriaFinanceira.update({
        where: { id: existing.id },
        data: { tipo: cat.tipo, descricaoUso: cat.descricaoUso, impactaResultado: cat.impactaResultado, grupoDre: cat.grupoDre, ativo: true },
      });
    } else {
      await prisma.categoriaFinanceira.create({ data: { ...cat, ativo: true } });
    }
  }

  const contasCaixa = [
    { nome: "Caixa físico", tipo: "caixa", saldoInicial: 0 },
    { nome: "Conta bancária", tipo: "banco", saldoInicial: 0 },
    { nome: "Cartão de crédito", tipo: "cartao", saldoInicial: 0 },
  ];
  for (const cc of contasCaixa) {
    const existing = await prisma.contaCaixa.findFirst({ where: { nome: cc.nome } });
    if (existing) {
      await prisma.contaCaixa.update({
        where: { id: existing.id },
        data: { tipo: cc.tipo, ativo: true },
      });
    } else {
      await prisma.contaCaixa.create({ data: { ...cc, ativo: true } });
    }
  }

  console.log("Seed OK:", {
    materiais: catalogo.materiaisCount,
    motores: catalogo.motoresCount,
    categorias: categorias.length,
    contasCaixa: contasCaixa.length,
    user: `${admin.email} (troque a senha no primeiro acesso)`,
  });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
