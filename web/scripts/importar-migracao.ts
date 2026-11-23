import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { Prisma, PrismaClient } from "@prisma/client";
import { z } from "zod";
import { loadEnvFile } from "./loadEnv";

loadEnvFile();

const prisma = new PrismaClient();

const entrySchema = z.object({
  sourceId: z.string().min(1),
  bank: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  history: z.string().min(1),
  counterparty: z.string().default(""),
  category: z.string().default(""),
  account: z.string().default(""),
  review: z.string().default(""),
  type: z.enum(["credito", "debito"]),
  amount: z.number().positive(),
  internalTransfer: z.boolean().default(false),
});

const proposalSchema = z.object({
  sourceRef: z.string().min(1),
  contractDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  signedByCustomer: z.boolean(),
  customer: z.object({
    name: z.string().min(2),
    address: z.string().default(""),
    city: z.string().default(""),
  }),
  total: z.number().positive(),
  itemDescription: z.string().min(1),
  materials: z.array(z.string().min(1)).min(1),
  activities: z.string().min(1),
  paymentMethods: z.array(z.string().min(1)).min(1),
  paymentTerms: z.string().min(1),
  deliveryTerm: z.string().min(1),
  warranty: z.string().min(1),
  observations: z.string().default(""),
});

const manifestSchema = z.object({
  version: z.literal(1),
  migrationId: z.string().regex(/^[a-z0-9-]+$/),
  bankAccountName: z.string().min(1),
  entries: z.array(entrySchema),
  proposals: z.array(proposalSchema),
});

type Manifest = z.infer<typeof manifestSchema>;
type Entry = z.infer<typeof entrySchema>;
type Proposal = z.infer<typeof proposalSchema>;

type Counters = {
  extratosCriados: number;
  extratosExistentes: number;
  titulosCriados: number;
  titulosExistentes: number;
  baixasCriadas: number;
  clientesCriados: number;
  clientesExistentes: number;
  propostasCriadas: number;
  propostasExistentes: number;
  vendasCriadas: number;
  ordensCriadas: number;
  categoriasCriadas: number;
};

function parseArgs() {
  const args = process.argv.slice(2);
  const fileIndex = args.indexOf("--file");
  if (fileIndex < 0 || !args[fileIndex + 1]) {
    throw new Error("Uso: npm run migrar:dados -- --file <manifesto.json> [--apply]");
  }
  return { file: resolve(args[fileIndex + 1]), apply: args.includes("--apply") };
}

function dataBr(date: string) {
  return new Date(`${date}T12:00:00-03:00`);
}

function addDays(date: Date, days: number) {
  const next = new Date(date);
  next.setUTCDate(next.getUTCDate() + days);
  return next;
}

function roundMoney(value: number) {
  return Math.round(value * 100) / 100;
}

function migrationKey(migrationId: string, sourceId: string) {
  return `${migrationId}:${sourceId}`;
}

function paymentMethod(entry: Entry) {
  const text = `${entry.history} ${entry.category}`.toLowerCase();
  if (text.includes("pix") || text.includes("transferência") || text.includes("transferencia")) return "Pix";
  if (text.includes("boleto")) return "Boleto";
  if (text.includes("cartão") || text.includes("cartao") || text.includes("fatura")) return "Cartão";
  return "Outro";
}

function categoryName(entry: Entry) {
  if (entry.review) return "A revisar";
  if (entry.account === "Recebimento de clientes") return "Vendas";
  if (entry.account === "Marketing e publicidade") return "Marketing";
  return entry.account || entry.category || (entry.type === "credito" ? "Outras entradas" : "Outras saídas");
}

function categoryType(entry: Entry) {
  return entry.type === "credito" ? "entrada" : "saida";
}

function extratoDescription(manifest: Manifest, entry: Entry) {
  const key = migrationKey(manifest.migrationId, entry.sourceId);
  const parts = [`[MIG:${key}]`, entry.history, entry.counterparty, `Banco: ${entry.bank}`];
  if (entry.account) parts.push(`Classificação: ${entry.account}`);
  if (entry.review) parts.push(entry.review);
  return parts.filter(Boolean).join(" — ");
}

async function findByMigrationData(
  tx: Prisma.TransactionClient,
  model: "contaFinanceira" | "cliente" | "proposta" | "venda" | "ordemProducao",
  key: string,
) {
  return (tx[model] as never as {
    findFirst: (args: unknown) => Promise<{ id: string } | null>;
  }).findFirst({ where: { dados: { path: ["migracao", "chave"], equals: key } }, select: { id: true } });
}

async function getOrCreateCategory(
  tx: Prisma.TransactionClient,
  name: string,
  type: string,
  apply: boolean,
  counters: Counters,
) {
  const found = await tx.categoriaFinanceira.findFirst({ where: { nome: name } });
  if (found) return found.id;
  if (!apply) return `dry-category:${name}`;
  const created = await tx.categoriaFinanceira.create({ data: { nome: name, tipo: type, ativo: true } });
  counters.categoriasCriadas += 1;
  return created.id;
}

async function importEntry(
  tx: Prisma.TransactionClient,
  manifest: Manifest,
  entry: Entry,
  accountId: string,
  apply: boolean,
  counters: Counters,
) {
  const key = migrationKey(manifest.migrationId, entry.sourceId);
  const description = extratoDescription(manifest, entry);
  const existingStatement = await tx.extratoBancario.findFirst({ where: { descricao: { startsWith: `[MIG:${key}]` } } });
  if (existingStatement) counters.extratosExistentes += 1;
  else if (apply) {
    await tx.extratoBancario.create({
      data: {
        data: dataBr(entry.date),
        descricao: description,
        valor: roundMoney(entry.amount),
        tipo: entry.type,
        conciliado: false,
      },
    });
    counters.extratosCriados += 1;
  }

  if (entry.internalTransfer) return;

  const existingTitle = await findByMigrationData(tx, "contaFinanceira", key);
  if (existingTitle) {
    counters.titulosExistentes += 1;
    return;
  }

  const categoryId = await getOrCreateCategory(tx, categoryName(entry), categoryType(entry), apply, counters);
  if (!apply) return;

  const paidAt = dataBr(entry.date);
  const amount = roundMoney(entry.amount);
  const title = await tx.contaFinanceira.create({
    data: {
      tipo: entry.type === "credito" ? "receber" : "pagar",
      descricao: `${entry.history}${entry.counterparty ? ` — ${entry.counterparty}` : ""}`,
      valor: amount,
      valorPago: amount,
      status: "pago",
      vencimento: paidAt,
      formaPagamento: paymentMethod(entry),
      categoriaId: categoryId,
      pagoEm: paidAt,
      dados: {
        migracao: {
          chave: key,
          origem: entry.bank,
          sourceId: entry.sourceId,
          categoriaOriginal: entry.category,
          contaOriginal: entry.account,
          revisao: entry.review,
        },
      },
      createdAt: paidAt,
    },
  });
  counters.titulosCriados += 1;

  await tx.baixaFinanceira.create({
    data: {
      contaId: title.id,
      valor: amount,
      pagoEm: paidAt,
      formaPagamento: paymentMethod(entry),
      contaCaixaId: accountId,
      observacao: `Importado de ${entry.bank} (${entry.sourceId})`,
      createdAt: paidAt,
    },
  });
  counters.baixasCriadas += 1;
}

async function getOrCreateCustomer(
  tx: Prisma.TransactionClient,
  manifest: Manifest,
  proposal: Proposal,
  userId: string,
  apply: boolean,
  counters: Counters,
) {
  const key = migrationKey(manifest.migrationId, `cliente:${proposal.sourceRef}`);
  const existingByMigration = await findByMigrationData(tx, "cliente", key);
  if (existingByMigration) {
    counters.clientesExistentes += 1;
    return existingByMigration.id;
  }
  const existingByName = await tx.cliente.findFirst({
    where: { nome: { equals: proposal.customer.name, mode: "insensitive" } },
    select: { id: true },
  });
  if (existingByName) {
    counters.clientesExistentes += 1;
    return existingByName.id;
  }
  if (!apply) return `dry-client:${proposal.sourceRef}`;
  const created = await tx.cliente.create({
    data: {
      nome: proposal.customer.name,
      cidade: proposal.customer.city,
      telefone: "",
      email: "",
      obs: `Cadastro migrado do contrato ${proposal.sourceRef}.`,
      userId,
      dados: {
        endereco: proposal.customer.address,
        cidade: proposal.customer.city,
        migracao: { chave: key, origem: "contrato-legado", referencia: proposal.sourceRef },
      },
      createdAt: dataBr(proposal.contractDate),
    },
  });
  counters.clientesCriados += 1;
  return created.id;
}

async function importProposal(
  tx: Prisma.TransactionClient,
  manifest: Manifest,
  proposal: Proposal,
  userId: string,
  apply: boolean,
  counters: Counters,
) {
  const key = migrationKey(manifest.migrationId, `proposta:${proposal.sourceRef}`);
  const existing = await findByMigrationData(tx, "proposta", key);
  if (existing) {
    counters.propostasExistentes += 1;
    return;
  }
  const customerId = await getOrCreateCustomer(tx, manifest, proposal, userId, apply, counters);
  if (!apply) return;

  const issuedAt = dataBr(proposal.contractDate);
  const status = proposal.signedByCustomer ? "aprovada" : "enviado";
  const scope = [
    "Descrição de materiais:",
    ...proposal.materials.map((item) => `- ${item}`),
    "",
    "Descrição das atividades:",
    proposal.activities,
  ].join("\n");
  const observations = [
    proposal.warranty,
    proposal.observations,
    proposal.signedByCustomer
      ? "Contrato assinado pelo cliente no documento de origem. Pagamento não confirmado no extrato disponível."
      : "Documento de origem sem assinatura visível do cliente. Pagamento não confirmado no extrato disponível.",
    `Referência legada: ${proposal.sourceRef}.`,
  ].filter(Boolean).join("\n");

  const created = await tx.proposta.create({
    data: {
      tipo: "peca_completa",
      status,
      clienteId: customerId,
      clienteNome: proposal.customer.name,
      userId,
      dados: {
        migracao: { chave: key, origem: "contrato-legado", referencia: proposal.sourceRef },
        medidas: { qtdPortas: 1 },
        acabamento: { obsInternas: proposal.materials.join("; ") },
        obs: observations,
      },
      calcSnapshot: {
        valorFinal: roundMoney(proposal.total),
        bom: proposal.materials.map((desc) => ({ desc, quantidade: 1, unidade: "un" })),
      },
      valorFinal: roundMoney(proposal.total),
      enviadoEm: issuedAt,
      validoAte: addDays(issuedAt, 30),
      tituloDocumento: `Contrato de serviço ${proposal.sourceRef}`,
      introducao: "Proposta migrada do contrato comercial emitido pela LH Portas.",
      escopo: scope,
      condicoesDocumento: `${proposal.paymentTerms} Formas aceitas: ${proposal.paymentMethods.join(", ")}.`,
      prazoExecucao: proposal.deliveryTerm,
      observacoesDocumento: observations,
      validadeDias: 30,
      corTema: "#C62828",
      clienteEndereco: [proposal.customer.address, proposal.customer.city].filter(Boolean).join(" - "),
      subtotalDocumento: roundMoney(proposal.total),
      totalDocumento: roundMoney(proposal.total),
      documentoSalvo: true,
      createdAt: issuedAt,
      updatedAt: issuedAt,
      itensDocumento: {
        create: {
          posicao: 1,
          descricao: proposal.itemDescription,
          detalhe: proposal.materials.join("; "),
          unidade: "serv.",
          quantidade: 1,
          valorUnitario: roundMoney(proposal.total),
          total: roundMoney(proposal.total),
        },
      },
    },
  });
  counters.propostasCriadas += 1;

  if (!proposal.signedByCustomer) return;

  const orderKey = migrationKey(manifest.migrationId, `ordem:${proposal.sourceRef}`);
  if (!(await findByMigrationData(tx, "ordemProducao", orderKey))) {
    await tx.ordemProducao.create({
      data: {
        propostaId: created.id,
        clienteNome: proposal.customer.name,
        status: "aguardando_fabricacao",
        dados: {
          migracao: { chave: orderKey, referencia: proposal.sourceRef },
          valorFinal: roundMoney(proposal.total),
          materiais: proposal.materials,
        },
        createdAt: issuedAt,
        updatedAt: issuedAt,
      },
    });
    counters.ordensCriadas += 1;
  }

  const saleKey = migrationKey(manifest.migrationId, `venda:${proposal.sourceRef}`);
  let saleId = (await findByMigrationData(tx, "venda", saleKey))?.id;
  if (!saleId) {
    const sale = await tx.venda.create({
      data: {
        propostaId: created.id,
        clienteNome: proposal.customer.name,
        valor: roundMoney(proposal.total),
        status: "ativa",
        formaPagamento: "A definir",
        dados: { migracao: { chave: saleKey, referencia: proposal.sourceRef } },
        createdAt: issuedAt,
      },
    });
    saleId = sale.id;
    counters.vendasCriadas += 1;
  }

  const salesCategoryId = await getOrCreateCategory(tx, "Vendas", "entrada", apply, counters);
  for (const installment of [
    { suffix: "contratacao", description: "50% na contratação", due: issuedAt },
    { suffix: "entrega", description: "50% na entrega", due: null },
  ]) {
    const titleKey = migrationKey(manifest.migrationId, `receber:${proposal.sourceRef}:${installment.suffix}`);
    if (await findByMigrationData(tx, "contaFinanceira", titleKey)) continue;
    await tx.contaFinanceira.create({
      data: {
        tipo: "receber",
        descricao: `${proposal.sourceRef} — ${proposal.customer.name} — ${installment.description}`,
        valor: roundMoney(proposal.total / 2),
        valorPago: 0,
        status: "pendente",
        vencimento: installment.due,
        formaPagamento: "A definir",
        categoriaId: salesCategoryId,
        clienteId: customerId,
        dados: {
          migracao: { chave: titleKey, referencia: proposal.sourceRef },
          propostaId: created.id,
          vendaId: saleId,
        },
        createdAt: issuedAt,
      },
    });
    counters.titulosCriados += 1;
  }
}

async function run() {
  const { file, apply } = parseArgs();
  const manifest = manifestSchema.parse(JSON.parse(readFileSync(file, "utf8")));
  const duplicatedEntryIds = manifest.entries
    .map((entry) => entry.sourceId)
    .filter((id, index, all) => all.indexOf(id) !== index);
  if (duplicatedEntryIds.length) throw new Error(`sourceId duplicado: ${duplicatedEntryIds.join(", ")}`);
  const duplicatedRefs = manifest.proposals
    .map((proposal) => proposal.sourceRef)
    .filter((ref, index, all) => all.indexOf(ref) !== index);
  if (duplicatedRefs.length) throw new Error(`sourceRef duplicada: ${duplicatedRefs.join(", ")}`);

  const counters: Counters = {
    extratosCriados: 0,
    extratosExistentes: 0,
    titulosCriados: 0,
    titulosExistentes: 0,
    baixasCriadas: 0,
    clientesCriados: 0,
    clientesExistentes: 0,
    propostasCriadas: 0,
    propostasExistentes: 0,
    vendasCriadas: 0,
    ordensCriadas: 0,
    categoriasCriadas: 0,
  };

  const result = await prisma.$transaction(async (tx) => {
    const admin = await tx.user.findFirst({ where: { perfil: "Admin" }, orderBy: { createdAt: "asc" } });
    if (!admin) throw new Error("Usuário administrador não encontrado");
    const bankAccount = await tx.contaCaixa.findFirst({
      where: { nome: manifest.bankAccountName, ativo: true },
    });
    if (!bankAccount) throw new Error(`Conta financeira não encontrada: ${manifest.bankAccountName}`);

    for (const entry of manifest.entries) {
      await importEntry(tx, manifest, entry, bankAccount.id, apply, counters);
    }
    for (const proposal of manifest.proposals) {
      await importProposal(tx, manifest, proposal, admin.id, apply, counters);
    }

    if (!apply) throw new Error("__DRY_RUN_ROLLBACK__");
    return counters;
  }, { timeout: 120_000 }).catch((error) => {
    if (error instanceof Error && error.message === "__DRY_RUN_ROLLBACK__") return counters;
    throw error;
  });

  const statementCredits = roundMoney(manifest.entries.filter((e) => e.type === "credito").reduce((sum, e) => sum + e.amount, 0));
  const statementDebits = roundMoney(manifest.entries.filter((e) => e.type === "debito").reduce((sum, e) => sum + e.amount, 0));
  const financialEntries = manifest.entries.filter((e) => !e.internalTransfer);
  const financialCredits = roundMoney(financialEntries.filter((e) => e.type === "credito").reduce((sum, e) => sum + e.amount, 0));
  const financialDebits = roundMoney(financialEntries.filter((e) => e.type === "debito").reduce((sum, e) => sum + e.amount, 0));

  console.log(JSON.stringify({
    mode: apply ? "apply" : "dry-run",
    migrationId: manifest.migrationId,
    expected: {
      statements: manifest.entries.length,
      financialTitlesFromStatements: financialEntries.length,
      internalTransfersOnlyInStatement: manifest.entries.length - financialEntries.length,
      proposals: manifest.proposals.length,
      approvedProposals: manifest.proposals.filter((p) => p.signedByCustomer).length,
      statementCredits,
      statementDebits,
      financialCredits,
      financialDebits,
    },
    result,
  }, null, 2));
}

run()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
