import { Prisma } from "@prisma/client";
import { prisma } from "@/models/db/prisma";
import { calcularTotaisDocumento, dataValidade, documentoEditavel, TRANSICOES_DOCUMENTO } from "./totais";
import { emailOuVazio, type DadosDocumento } from "./schema";
import { custoDeItensParaLucroEstimado, custoParaLucroEstimado } from "./lucro";
import { ErroDocumento } from "./erros";
import { enderecoDoCadastro, sugerirDocumento, type SugestaoDocumento } from "./sugerir";
import { PRODUCT_NAME } from "@/lib/branding";

export { ErroDocumento };

const INCLUDE = {
  cliente: true,
  user: { select: { id: true, name: true } },
  itensDocumento: { orderBy: { posicao: "asc" as const } },
} satisfies Prisma.PropostaInclude;

type PropostaCompleta = Prisma.PropostaGetPayload<{ include: typeof INCLUDE }>;

export type ItemDocumentoView = {
  posicao: number;
  descricao: string;
  detalhe: string | null;
  unidade: string;
  quantidade: number;
  valorUnitario: number;
  custoUnitario: number | null;
  materialId: string | null;
  total: number;
};

export type DocumentoView = {
  id: string;
  numero: number;
  tipo: string;
  status: string;
  valorFinal: number;
  custoParaLucro: number | null;
  pendenciasCusto: string[];
  impostoEstimadoPct: number;
  comissaoEstimadoPct: number;
  editavel: boolean;
  sugerido: boolean;
  motivoRecusa: string;
  responsavel: string | null;
  corTema: string;
  titulo: string;
  introducao: string;
  escopo: string;
  condicoesPagamento: string;
  prazoExecucao: string;
  observacoes: string;
  validadeDias: number;
  dataEmissao: string;
  validaAte: string;
  descontoTipo: "FIXO" | "PERCENTUAL" | null;
  descontoValor: number;
  subtotal: number;
  desconto: number;
  total: number;
  clienteId: string | null;
  clienteNome: string;
  clienteDocumento: string;
  clienteEmail: string;
  clienteTelefone: string;
  clienteEndereco: string;
  logoUrl: string;
  empresaLogoUrl: string;
  empresaNome: string;
  itens: ItemDocumentoView[];
};

async function empresaConfig() {
  return prisma.empresaConfig.findUnique({ where: { id: 1 } });
}

function descontoTipo(valor: string | null | undefined): "FIXO" | "PERCENTUAL" | null {
  return valor === "FIXO" || valor === "PERCENTUAL" ? valor : null;
}

function custoEpendencias(
  proposta: PropostaCompleta,
  itens: ItemDocumentoView[],
) {
  if (proposta.tipo === "peca_completa" || proposta.tipo === "revendedor") {
    const custo = custoParaLucroEstimado(proposta.tipo, proposta.calcSnapshot);
    const snapshot = proposta.calcSnapshot && typeof proposta.calcSnapshot === "object"
      ? proposta.calcSnapshot as Record<string, unknown>
      : null;
    const itensPendentes = Array.isArray(snapshot?.custosPendentes)
      ? snapshot.custosPendentes
          .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === "object")
          .map((item) => String(item.nome || "").trim())
          .filter(Boolean)
      : [];
    return {
      custo,
      pendencias: custo === null
        ? itensPendentes.length ? itensPendentes : ["Recalcule a apuração da porta e resolva os custos pendentes"]
        : [],
    };
  }
  return custoDeItensParaLucroEstimado(
    proposta.tipo,
    itens.map((item) => ({
      descricao: item.descricao,
      quantidade: item.quantidade,
      custoUnitario: item.custoUnitario,
    })),
  );
}

function percentuaisEstimativa(tipo: string, empresa: Awaited<ReturnType<typeof empresaConfig>>) {
  return {
    impostoEstimadoPct: tipo === "servicos" ? empresa?.impostoServicoPct ?? 6 : empresa?.impostoVendaPct ?? 8,
    comissaoEstimadoPct: tipo === "peca_completa" || tipo === "revendedor" ? 0 : empresa?.comissaoVendedorPct ?? 5,
  };
}

function viewDeSugestao(proposta: PropostaCompleta, sugestao: SugestaoDocumento, logoEmpresa: string, nomeEmpresa: string, empresa: Awaited<ReturnType<typeof empresaConfig>>): DocumentoView {
  const tipo = descontoTipo(proposta.descontoTipo);
  const itensCalc = calcularTotaisDocumento(sugestao.itens, tipo, proposta.descontoValor);
  const emissao = proposta.createdAt;
  const itens: ItemDocumentoView[] = sugestao.itens.map((item, indice) => ({
    posicao: indice + 1,
    descricao: item.descricao,
    detalhe: item.detalhe || null,
    unidade: item.unidade || "un",
    quantidade: item.quantidade,
    valorUnitario: item.valorUnitario,
    custoUnitario: item.custoUnitario ?? null,
    materialId: item.materialId ?? null,
    total: itensCalc.totaisItens[indice],
  }));
  const estimativa = custoEpendencias(proposta, itens);
  return {
    id: proposta.id,
    numero: proposta.numero,
    tipo: proposta.tipo,
    status: proposta.status,
    valorFinal: proposta.valorFinal,
    custoParaLucro: estimativa.custo,
    pendenciasCusto: estimativa.pendencias,
    ...percentuaisEstimativa(proposta.tipo, empresa),
    editavel: documentoEditavel(proposta.status),
    sugerido: true,
    motivoRecusa: proposta.motivoRecusa,
    responsavel: proposta.user?.name ?? null,
    corTema: sugestao.corTema,
    titulo: sugestao.titulo,
    introducao: sugestao.introducao,
    escopo: sugestao.escopo,
    condicoesPagamento: sugestao.condicoesPagamento,
    prazoExecucao: sugestao.prazoExecucao,
    observacoes: sugestao.observacoes,
    validadeDias: sugestao.validadeDias,
    dataEmissao: emissao.toISOString(),
    validaAte: dataValidade(emissao, sugestao.validadeDias).toISOString(),
    descontoTipo: tipo,
    descontoValor: proposta.descontoValor,
    subtotal: itensCalc.subtotal,
    desconto: itensCalc.desconto,
    total: itensCalc.total,
    clienteId: proposta.clienteId,
    clienteNome: sugestao.clienteNome || proposta.clienteNome,
    clienteDocumento: sugestao.clienteDocumento,
    clienteEmail: sugestao.clienteEmail,
    clienteTelefone: sugestao.clienteTelefone,
    clienteEndereco: sugestao.clienteEndereco,
    logoUrl: proposta.logoDocumentoUrl || logoEmpresa,
    empresaLogoUrl: logoEmpresa,
    empresaNome: nomeEmpresa,
    itens,
  };
}

function viewSalva(proposta: PropostaCompleta, logoEmpresa: string, nomeEmpresa: string, empresa: Awaited<ReturnType<typeof empresaConfig>>): DocumentoView {
  const tipo = descontoTipo(proposta.descontoTipo);
  const totais = calcularTotaisDocumento(
    proposta.itensDocumento.map((item) => ({
      quantidade: item.quantidade,
      valorUnitario: item.valorUnitario,
    })),
    tipo,
    proposta.descontoValor,
  );
  const itens: ItemDocumentoView[] = proposta.itensDocumento.map((item, indice) => ({
    posicao: item.posicao || indice + 1,
    descricao: item.descricao,
    detalhe: item.detalhe || null,
    unidade: item.unidade,
    quantidade: item.quantidade,
    valorUnitario: item.valorUnitario,
    custoUnitario: item.custoUnitario,
    materialId: item.materialId,
    total: totais.totaisItens[indice] ?? item.total,
  }));
  const estimativa = custoEpendencias(proposta, itens);
  const emissao = proposta.createdAt;
  return {
    id: proposta.id,
    numero: proposta.numero,
    tipo: proposta.tipo,
    status: proposta.status,
    valorFinal: proposta.valorFinal,
    custoParaLucro: estimativa.custo,
    pendenciasCusto: estimativa.pendencias,
    ...percentuaisEstimativa(proposta.tipo, empresa),
    editavel: documentoEditavel(proposta.status),
    sugerido: false,
    motivoRecusa: proposta.motivoRecusa,
    responsavel: proposta.user?.name ?? null,
    corTema: proposta.corTema || "#C62828",
    titulo: proposta.tituloDocumento,
    introducao: proposta.introducao,
    escopo: proposta.escopo,
    condicoesPagamento: proposta.condicoesDocumento,
    prazoExecucao: proposta.prazoExecucao,
    observacoes: proposta.observacoesDocumento,
    validadeDias: proposta.validadeDias,
    dataEmissao: emissao.toISOString(),
    validaAte: dataValidade(emissao, proposta.validadeDias).toISOString(),
    descontoTipo: tipo,
    descontoValor: proposta.descontoValor,
    subtotal: totais.subtotal,
    desconto: totais.desconto,
    total: totais.total,
    clienteId: proposta.clienteId,
    clienteNome: proposta.clienteNome,
    clienteDocumento: proposta.clienteDocumento,
    clienteEmail: proposta.clienteEmailDoc,
    clienteTelefone: proposta.clienteTelefoneDoc,
    clienteEndereco: proposta.clienteEndereco,
    logoUrl: proposta.logoDocumentoUrl || logoEmpresa,
    empresaLogoUrl: logoEmpresa,
    empresaNome: nomeEmpresa,
    itens,
  };
}

async function carregar(id: string) {
  const proposta = await prisma.proposta.findUnique({ where: { id }, include: INCLUDE });
  if (!proposta) throw new ErroDocumento("Proposta não encontrada.", 404);
  return proposta;
}

export async function obterDocumento(id: string, forcarSugestao = false): Promise<DocumentoView> {
  const [proposta, empresa] = await Promise.all([carregar(id), empresaConfig()]);
  return montarDocumento(proposta, empresa, forcarSugestao);
}

function montarDocumento(proposta: PropostaCompleta, empresa: Awaited<ReturnType<typeof empresaConfig>>, forcarSugestao = false) {
  const logoEmpresa = empresa?.logoUrl || "";
  const nomeEmpresa = empresa?.nome || PRODUCT_NAME;
  if (proposta.documentoSalvo && proposta.itensDocumento.length > 0 && !forcarSugestao) {
    return viewSalva(proposta, logoEmpresa, nomeEmpresa, empresa);
  }
  const sugestao = sugerirDocumento({
    tipo: proposta.tipo,
    clienteNome: proposta.clienteNome,
    valorFinal: proposta.valorFinal,
    dados: proposta.dados,
    calcSnapshot: proposta.calcSnapshot,
    cliente: proposta.cliente,
    empresa: {
      prazoEntregaPadrao: empresa?.prazoEntregaPadrao,
      validadePropostaDias: empresa?.validadePropostaDias,
      corPrimaria: empresa?.corPrimaria,
      condicoesPagamento: empresa?.condicoesPagamento,
      formasPagamento: empresa?.formasPagamento,
      descontoAVistaPct: empresa?.descontoAVistaPct,
    },
  });
  return viewDeSugestao(proposta, sugestao, logoEmpresa, nomeEmpresa, empresa);
}

export async function salvarDescontoDocumento(id: string, tipo: DocumentoView["descontoTipo"], valor: number) {
  const [proposta, empresa] = await Promise.all([carregar(id), empresaConfig()]);
  if (!documentoEditavel(proposta.status)) {
    throw new ErroDocumento("Esta proposta está finalizada e não pode ter o desconto alterado.", 409);
  }
  const documento = montarDocumento(proposta, empresa);
  if (tipo === "PERCENTUAL" && valor > 100) {
    throw new ErroDocumento("O desconto percentual deve ser de no máximo 100%.");
  }
  if (tipo === "FIXO" && valor > documento.subtotal) {
    throw new ErroDocumento("O desconto não pode ser maior que o subtotal.");
  }
  const totais = calcularTotaisDocumento(documento.itens, tipo, valor);
  const atualizaValorFinal = proposta.tipo === "materiais" || proposta.tipo === "servicos";
  const resultado = await prisma.proposta.updateMany({
    where: { id, updatedAt: proposta.updatedAt, status: proposta.status },
    data: {
      descontoTipo: tipo,
      descontoValor: tipo ? valor : 0,
      subtotalDocumento: totais.subtotal,
      totalDocumento: totais.total,
      ...(atualizaValorFinal ? { valorFinal: totais.total } : {}),
    },
  });
  if (resultado.count === 0) throw new ErroDocumento("A proposta mudou. Reabra a apuração e tente novamente.", 409);
  return obterDocumento(id);
}

async function resolverCliente(dados: DadosDocumento) {
  const email = emailOuVazio(dados.clienteEmail);
  if (!dados.clienteId) {
    const nome = dados.clienteNome?.trim() || "";
    if (nome.length < 2) throw new ErroDocumento("Informe o nome do cliente.");
    return {
      clienteId: null as string | null,
      clienteNome: nome,
      clienteDocumento: dados.clienteDocumento?.trim() || "",
      clienteEmailDoc: email,
      clienteTelefoneDoc: dados.clienteTelefone?.trim() || "",
      clienteEndereco: dados.clienteEndereco?.trim() || "",
    };
  }

  const cliente = await prisma.cliente.findUnique({ where: { id: dados.clienteId } });
  if (!cliente) throw new ErroDocumento("Cliente não encontrado.", 404);
  const cadastro = enderecoDoCadastro(cliente);
  return {
    clienteId: cliente.id,
    clienteNome: dados.clienteNome?.trim() || cliente.nome,
    clienteDocumento: dados.clienteDocumento?.trim() || cadastro.documento,
    clienteEmailDoc: email || cliente.email || "",
    clienteTelefoneDoc: dados.clienteTelefone?.trim() || cliente.telefone || "",
    clienteEndereco: dados.clienteEndereco?.trim() || cadastro.endereco,
  };
}

export async function salvarDocumento(id: string, dados: DadosDocumento) {
  const atual = await carregar(id);
  if (!documentoEditavel(atual.status)) {
    throw new ErroDocumento(
      "Proposta aprovada, recusada ou expirada não pode ser editada. Duplique para criar uma nova versão.",
      409,
    );
  }

  const cliente = await resolverCliente(dados);
  const tipo = dados.descontoTipo ?? null;
  if (tipo !== descontoTipo(atual.descontoTipo) || (tipo && (dados.descontoValor ?? 0) !== atual.descontoValor)) {
    throw new ErroDocumento("O desconto é definido na Apuração. Reabra a proposta para carregar o valor salvo.", 409);
  }
  const totais = calcularTotaisDocumento(dados.itens, tipo, dados.descontoValor);

  await prisma.$transaction(async (tx) => {
    const materialIds = [...new Set(dados.itens.flatMap((item) => item.materialId ? [item.materialId] : []))];
    const materiais = materialIds.length
      ? await tx.material.findMany({ where: { id: { in: materialIds } }, select: { id: true, custo: true } })
      : [];
    const materiaisPorId = new Map(materiais.map((material) => [material.id, material]));
    if (materiaisPorId.size !== materialIds.length) {
      throw new ErroDocumento("Um material do catálogo não está mais disponível. Selecione outro ou informe o custo interno.", 409);
    }
    const bloqueio = await tx.proposta.updateMany({
      where: { id, updatedAt: atual.updatedAt, status: atual.status },
      data: { updatedAt: new Date() },
    });
    if (bloqueio.count === 0) throw new ErroDocumento("A proposta mudou. Reabra a proposta e tente novamente.", 409);
    await tx.propostaItem.deleteMany({ where: { propostaId: id } });
    await tx.proposta.update({
      where: { id },
      data: {
        ...cliente,
        tituloDocumento: dados.titulo.trim(),
        introducao: dados.introducao?.trim() || "",
        escopo: dados.escopo?.trim() || "",
        condicoesDocumento: dados.condicoesPagamento?.trim() || "",
        prazoExecucao: dados.prazoExecucao?.trim() || "",
        observacoesDocumento: dados.observacoes?.trim() || "",
        validadeDias: dados.validadeDias,
        descontoTipo: tipo,
        descontoValor: tipo ? Number(dados.descontoValor) || 0 : 0,
        corTema: dados.corTema,
        subtotalDocumento: totais.subtotal,
        totalDocumento: totais.total,
        ...(atual.tipo === "materiais" || atual.tipo === "servicos" ? { valorFinal: totais.total } : {}),
        documentoSalvo: true,
        itensDocumento: {
          create: dados.itens.map((item, indice) => ({
            posicao: indice + 1,
            descricao: item.descricao.trim(),
            detalhe: item.detalhe?.trim() || "",
            unidade: item.unidade?.trim() || "un",
            quantidade: item.quantidade,
            valorUnitario: item.valorUnitario,
            materialId: item.materialId || null,
            custoUnitario: item.materialId
              ? ((materiaisPorId.get(item.materialId)?.custo ?? 0) > 0 ? materiaisPorId.get(item.materialId)!.custo : null)
              : item.custoUnitario ?? null,
            total: totais.totaisItens[indice],
          })),
        },
      },
    });
  });

  return obterDocumento(id);
}

export async function alterarSituacaoDocumento(id: string, situacao: string, motivo?: string) {
  const proposta = await prisma.proposta.findUnique({
    where: { id },
    select: { id: true, status: true, enviadoEm: true },
  });
  if (!proposta) throw new ErroDocumento("Proposta não encontrada.", 404);
  if (proposta.status === situacao) throw new ErroDocumento("A proposta já está nesta situação.");
  const permitidas = TRANSICOES_DOCUMENTO[proposta.status] || [];
  if (!permitidas.includes(situacao)) {
    throw new ErroDocumento(`Não é possível mudar de ${proposta.status} para ${situacao}.`);
  }

  await prisma.proposta.update({
    where: { id },
    data: {
      status: situacao,
      motivoRecusa: situacao === "recusada" ? motivo?.trim() || "" : "",
      enviadoEm: situacao === "enviado" && !proposta.enviadoEm ? new Date() : proposta.enviadoEm,
    },
  });
  return obterDocumento(id);
}

export async function duplicarDocumento(id: string, usuarioId: string) {
  const origem = await carregar(id);
  const copia = await prisma.proposta.create({
    data: {
      tipo: origem.tipo,
      status: "rascunho",
      clienteId: origem.clienteId,
      clienteNome: origem.clienteNome,
      userId: usuarioId,
      dados: origem.dados as Prisma.InputJsonValue,
      calcSnapshot: origem.calcSnapshot === null ? undefined : (origem.calcSnapshot as Prisma.InputJsonValue),
      valorFinal: origem.valorFinal,
      tituloDocumento: origem.tituloDocumento,
      introducao: origem.introducao,
      escopo: origem.escopo,
      condicoesDocumento: origem.condicoesDocumento,
      prazoExecucao: origem.prazoExecucao,
      observacoesDocumento: origem.observacoesDocumento,
      validadeDias: origem.validadeDias,
      descontoTipo: origem.descontoTipo,
      descontoValor: origem.descontoValor,
      corTema: origem.corTema,
      clienteDocumento: origem.clienteDocumento,
      clienteEmailDoc: origem.clienteEmailDoc,
      clienteTelefoneDoc: origem.clienteTelefoneDoc,
      clienteEndereco: origem.clienteEndereco,
      subtotalDocumento: origem.subtotalDocumento,
      totalDocumento: origem.totalDocumento,
      documentoSalvo: origem.documentoSalvo,
      logoDocumentoUrl: origem.logoDocumentoUrl,
      itensDocumento: {
        create: origem.itensDocumento.map((item) => ({
          posicao: item.posicao,
          descricao: item.descricao,
          detalhe: item.detalhe,
          unidade: item.unidade,
          quantidade: item.quantidade,
          valorUnitario: item.valorUnitario,
          custoUnitario: item.custoUnitario,
          materialId: item.materialId,
          total: item.total,
        })),
      },
    },
    select: { id: true, numero: true },
  });
  return copia;
}

export async function definirLogoDocumento(id: string, url: string) {
  const proposta = await prisma.proposta.findUnique({ where: { id }, select: { id: true, status: true } });
  if (!proposta) throw new ErroDocumento("Proposta não encontrada.", 404);
  if (!documentoEditavel(proposta.status)) {
    throw new ErroDocumento("Esta proposta não pode mais trocar o logo. Duplique para uma nova versão.", 409);
  }
  await prisma.proposta.update({ where: { id }, data: { logoDocumentoUrl: url } });
  return { url };
}

export async function sugestoesDeItens(busca?: string) {
  const termo = busca?.trim();
  const registros = await prisma.propostaItem.findMany({
    where: termo ? { descricao: { contains: termo, mode: "insensitive" } } : {},
    orderBy: { proposta: { updatedAt: "desc" } },
    select: {
      descricao: true,
      detalhe: true,
      unidade: true,
      valorUnitario: true,
      custoUnitario: true,
      materialId: true,
    },
    take: 200,
  });
  const vistos = new Map<string, (typeof registros)[number]>();
  for (const registro of registros) {
    const chave = registro.descricao.trim().toLowerCase();
    if (!vistos.has(chave)) vistos.set(chave, registro);
    if (vistos.size >= 20) break;
  }
  return [...vistos.values()];
}

export async function indicadoresDocumentos() {
  const inicioMes = new Date();
  inicioMes.setDate(1);
  inicioMes.setHours(0, 0, 0, 0);

  const linhas = await prisma.proposta.findMany({
    select: {
      status: true,
      valorFinal: true,
      totalDocumento: true,
      documentoSalvo: true,
      updatedAt: true,
    },
  });

  const valor = (linha: (typeof linhas)[number]) =>
    linha.documentoSalvo ? linha.totalDocumento : linha.valorFinal;
  const somar = (grupo: typeof linhas) =>
    Math.round(grupo.reduce((total, linha) => total + valor(linha), 0) * 100) / 100;

  const abertas = linhas.filter((linha) => ["rascunho", "pronta", "enviado"].includes(linha.status));
  const ganhas = linhas.filter((linha) => linha.status === "aprovada");
  const perdidas = linhas.filter((linha) => linha.status === "recusada" || linha.status === "expirada");
  const aprovadasMes = ganhas.filter((linha) => linha.updatedAt >= inicioMes);
  const decididasMes = linhas.filter(
    (linha) => ["aprovada", "recusada", "expirada"].includes(linha.status) && linha.updatedAt >= inicioMes,
  );
  const decididas = ganhas.length + perdidas.length;

  return {
    emAberto: abertas.length,
    valorEmNegociacao: somar(abertas),
    aprovadasNoMes: aprovadasMes.length,
    valorAprovadoNoMes: somar(aprovadasMes),
    decididasNoMes: decididasMes.length,
    taxaAprovacao: decididas > 0 ? Math.round((ganhas.length / decididas) * 1000) / 10 : null,
  };
}
