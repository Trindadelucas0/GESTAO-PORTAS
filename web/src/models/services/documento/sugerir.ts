import { juntarLista } from "./formato";
import { arredondar } from "./totais";
import { ErroDocumento } from "./erros";
import { EntradaApuracaoInvalida, quantidadePortas } from "@/models/calc/calcEngine";

const TIPO_LABEL: Record<string, string> = {
  peca_completa: "Porta automática",
  revendedor: "Porta automática (revendedor)",
  materiais: "Fornecimento de materiais",
  servicos: "Prestação de serviços",
};

type Medidas = {
  larguraVaoM?: number;
  alturaVaoM?: number;
  tipoInstalacao?: string;
  guiaCm?: number;
  lamina?: string;
  qtdPortas?: number;
  ladoMotor?: string;
};

type Acabamento = {
  acabamento?: string;
  travaLaminas?: boolean;
  soleira?: boolean;
  fitaPvc?: boolean;
  corFita?: string;
  borrachaSoleira?: boolean;
  central220v?: boolean;
  obsInternas?: string;
};

type ItemLivre = {
  nome?: string;
  qtd?: number;
  valor?: number;
  unidade?: string;
  desconto?: number;
  custoUnitario?: number;
  materialId?: string;
};

type Snap = {
  qtdPortas?: number;
  central220vInclusa?: boolean;
  bom?: Array<{ desc?: string; quantidade?: number; unidade?: string }>;
  motor?: { nome?: string };
  eixo?: { nome?: string };
  area?: number;
  valorFinal?: number;
};

export type EmpresaSugestao = {
  prazoEntregaPadrao?: string | null;
  validadePropostaDias?: number | null;
  corPrimaria?: string | null;
  condicoesPagamento?: unknown;
  formasPagamento?: unknown;
  descontoAVistaPct?: number | null;
};

export type ClienteSugestao = {
  nome?: string | null;
  telefone?: string | null;
  email?: string | null;
  cidade?: string | null;
  dados?: unknown;
};

export type OrigemSugestao = {
  tipo: string;
  clienteNome: string;
  valorFinal: number;
  dados: unknown;
  calcSnapshot: unknown;
  empresa: EmpresaSugestao;
  cliente?: ClienteSugestao | null;
};

export type ItemSugerido = {
  descricao: string;
  detalhe: string;
  unidade: string;
  quantidade: number;
  valorUnitario: number;
  custoUnitario?: number | null;
  materialId?: string | null;
};

export type SugestaoDocumento = {
  titulo: string;
  introducao: string;
  escopo: string;
  condicoesPagamento: string;
  prazoExecucao: string;
  observacoes: string;
  validadeDias: number;
  corTema: string;
  clienteNome: string;
  clienteDocumento: string;
  clienteEmail: string;
  clienteTelefone: string;
  clienteEndereco: string;
  itens: ItemSugerido[];
};

function comoObjeto(valor: unknown): Record<string, unknown> {
  return valor && typeof valor === "object" && !Array.isArray(valor) ? (valor as Record<string, unknown>) : {};
}

export function enderecoDoCadastro(cliente: ClienteSugestao | null | undefined): {
  documento: string;
  endereco: string;
} {
  const dados = comoObjeto(cliente?.dados);
  const documento = String(dados.cpfCnpj || dados.documento || "");
  const rua = [dados.endereco, dados.numero, dados.bairro].filter(Boolean).join(", ");
  const local = [cliente?.cidade || dados.cidade, dados.uf].filter(Boolean).join("/");
  const linha = [rua, local].filter((parte) => String(parte).trim()).join(" - ");
  const cep = dados.cep ? `CEP ${dados.cep}` : "";
  return { documento, endereco: [linha, cep].filter(Boolean).join(" - ") };
}

function extrasAcabamento(acabamento: Acabamento, centralInclusa: boolean): string[] {
  const extras: string[] = [];
  if (acabamento.travaLaminas !== false) extras.push("trava-lâminas");
  if (acabamento.soleira !== false) extras.push("soleira");
  if (acabamento.borrachaSoleira !== false) extras.push("borracha de soleira");
  if (acabamento.fitaPvc !== false) extras.push(`fita PVC${acabamento.corFita ? ` ${acabamento.corFita}` : ""}`);
  if (centralInclusa) extras.push("central 220 V inclusa no kit do motor");
  else if (acabamento.central220v !== false) extras.push("central 220V");
  return extras;
}

function itensDePortas(titulo: string, detalhe: string, quantidade: number, total: number): ItemSugerido[] {
  const totalCentavos = Math.round(total * 100);
  const unitarioCentavos = Math.floor(totalCentavos / quantidade);
  const resto = totalCentavos - unitarioCentavos * quantidade;
  const item = { descricao: titulo, detalhe, unidade: "un" };
  const itens = [{ ...item, quantidade: quantidade - resto, valorUnitario: unitarioCentavos / 100 }];
  if (resto > 0) itens.push({ ...item, quantidade: resto, valorUnitario: (unitarioCentavos + 1) / 100 });
  return itens;
}

function itensDeLista(linhas: ItemLivre[], valorFinal: number): ItemSugerido[] {
  const itens = linhas
    .filter((linha) => String(linha.nome || "").trim())
    .map((linha) => {
      const quantidade = Number(linha.qtd) > 0 ? Number(linha.qtd) : 1;
      const unitario = Number(linha.valor) || 0;
      const desconto = Number(linha.desconto) || 0;
      const total = Math.max(0, arredondar(quantidade * unitario - desconto));
      const valorUnitario = quantidade > 0 ? arredondar(total / quantidade) : 0;
      return {
        descricao: String(linha.nome).trim(),
        detalhe: "",
        unidade: String(linha.unidade || "un"),
        quantidade,
        valorUnitario,
        custoUnitario: Number.isFinite(linha.custoUnitario) && Number(linha.custoUnitario) >= 0
          ? Number(linha.custoUnitario)
          : null,
        materialId: linha.materialId || null,
      };
    });

  if (itens.length === 0) {
    return [
      {
        descricao: "Orçamento consolidado",
        detalhe: "",
        unidade: "un",
        quantidade: 1,
        valorUnitario: arredondar(valorFinal),
        custoUnitario: null,
        materialId: null,
      },
    ];
  }

  const soma = arredondar(itens.reduce((total, item) => total + item.quantidade * item.valorUnitario, 0));
  const diferenca = arredondar(valorFinal - soma);
  if (diferenca > 0.009) {
    itens.push({
      descricao: "Impostos e encargos",
      detalhe: "Diferença para fechar o total da apuração.",
      unidade: "un",
      quantidade: 1,
      valorUnitario: diferenca,
      custoUnitario: null,
      materialId: null,
    });
  }
  return itens;
}

/**
 * Monta o rascunho do PDF a partir do orçamento já calculado.
 * O total da porta sai de valorFinal (Denara). Custos e comissão não entram no texto do cliente.
 */
export function sugerirDocumento(origem: OrigemSugestao): SugestaoDocumento {
  const dados = comoObjeto(origem.dados);
  const medidas = comoObjeto(dados.medidas) as Medidas;
  const acabamento = comoObjeto(dados.acabamento) as Acabamento;
  const snap = (origem.calcSnapshot || {}) as Snap;
  const cadastro = enderecoDoCadastro(origem.cliente);
  const porta = origem.tipo === "peca_completa" || origem.tipo === "revendedor";
  const valorFinal = arredondar(porta ? snap.valorFinal ?? origem.valorFinal : origem.valorFinal || snap.valorFinal || 0);
  let qtdApurada = 1;
  if (porta) {
    try {
      qtdApurada = quantidadePortas(snap.qtdPortas);
      if (quantidadePortas(medidas.qtdPortas) !== qtdApurada) {
        throw new ErroDocumento("A quantidade em Medidas diverge da Apuração. Abra Apuração e clique em Recalcular antes de gerar a proposta.", 409);
      }
    } catch (erro) {
      if (erro instanceof EntradaApuracaoInvalida) throw new ErroDocumento(erro.message, 409);
      throw erro;
    }
  }

  const largura = Number(medidas.larguraVaoM) || 0;
  const altura = Number(medidas.alturaVaoM) || 0;
  const medida = largura && altura ? `${largura} × ${altura} m` : "";
  const tituloBase = TIPO_LABEL[origem.tipo] || "Proposta comercial";
  const titulo = medida && porta ? `${tituloBase} ${medida}` : tituloBase;

  const detalhePorta = [
    medida ? `Vão ${medida}` : "",
    medidas.tipoInstalacao ? `instalação ${String(medidas.tipoInstalacao).replaceAll("_", " ")}` : "",
    medidas.guiaCm ? `guia ${medidas.guiaCm} cm` : "",
    medidas.lamina || "",
    acabamento.acabamento ? `acabamento ${acabamento.acabamento}` : "",
    snap.motor?.nome ? `motor ${snap.motor.nome}` : "",
    snap.eixo?.nome ? `eixo ${snap.eixo.nome}` : "",
    snap.area ? `área ${snap.area} m²` : "",
    medidas.ladoMotor ? `lado do motor ${medidas.ladoMotor}` : "",
    qtdApurada > 1 ? `${qtdApurada} portas no pedido` : "",
  ]
    .filter(Boolean)
    .join(" · ");

  const bom = (snap.bom || [])
    .filter((item) => item.desc)
    .slice(0, 14)
    .map((item) => `${item.desc} (${item.quantidade ?? 1} ${item.unidade || "un"})`);

  const extras = extrasAcabamento(acabamento, snap.central220vInclusa === true);
  const escopoPartes = [
    porta ? "Fornecimento e condições da porta automática conforme a apuração desta proposta." : "",
    detalhePorta,
    extras.length ? `Inclui ${extras.join(", ")}.` : "",
    bom.length ? `Composição: ${bom.join("; ")}.` : "",
  ].filter(Boolean);

  const itensLivres = Array.isArray(dados.itens) ? (dados.itens as ItemLivre[]) : [];
  const itens = porta
    ? itensDePortas(tituloBase, detalhePorta, qtdApurada, valorFinal)
    : itensDeLista(itensLivres, valorFinal);

  const condicoes = [
    juntarLista(origem.empresa.condicoesPagamento),
    juntarLista(origem.empresa.formasPagamento) ? `Formas: ${juntarLista(origem.empresa.formasPagamento)}` : "",
    Number(origem.empresa.descontoAVistaPct) > 0
      ? `À vista, desconto de ${origem.empresa.descontoAVistaPct}% pode ser aplicado no campo de desconto.`
      : "",
  ]
    .filter(Boolean)
    .join(". ");

  const observacoes = String(dados.obs || "").trim();

  return {
    titulo,
    introducao: porta
      ? "Agradecemos a oportunidade de apresentar esta proposta de porta automática, apurada com as medidas e o acabamento informados."
      : "Agradecemos a oportunidade de apresentar esta proposta. Abaixo estão os itens, os valores e as condições comerciais.",
    escopo: escopoPartes.join("\n"),
    condicoesPagamento: condicoes,
    prazoExecucao: origem.empresa.prazoEntregaPadrao || "",
    observacoes,
    validadeDias: Math.max(1, Number(origem.empresa.validadePropostaDias) || 30),
    corTema: /^#[0-9a-fA-F]{6}$/.test(origem.empresa.corPrimaria || "")
      ? String(origem.empresa.corPrimaria)
      : "#C62828",
    clienteNome: origem.cliente?.nome || origem.clienteNome || "",
    clienteDocumento: cadastro.documento,
    clienteEmail: origem.cliente?.email || "",
    clienteTelefone: origem.cliente?.telefone || "",
    clienteEndereco: cadastro.endereco,
    itens,
  };
}
