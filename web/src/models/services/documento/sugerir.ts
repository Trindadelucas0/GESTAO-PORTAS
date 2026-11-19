import { juntarLista } from "./formato";
import { arredondar } from "./totais";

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
};

type Snap = {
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

function extrasAcabamento(acabamento: Acabamento): string[] {
  const extras: string[] = [];
  if (acabamento.travaLaminas !== false) extras.push("trava-lâminas");
  if (acabamento.soleira !== false) extras.push("soleira");
  if (acabamento.borrachaSoleira !== false) extras.push("borracha de soleira");
  if (acabamento.fitaPvc !== false) extras.push(`fita PVC${acabamento.corFita ? ` ${acabamento.corFita}` : ""}`);
  if (acabamento.central220v !== false) extras.push("central 220V");
  return extras;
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
  const valorFinal = arredondar(origem.valorFinal || snap.valorFinal || 0);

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
    Number(medidas.qtdPortas) > 1 ? `${medidas.qtdPortas} portas no pedido` : "",
  ]
    .filter(Boolean)
    .join(" · ");

  const bom = (snap.bom || [])
    .filter((item) => item.desc)
    .slice(0, 14)
    .map((item) => `${item.desc} (${item.quantidade ?? 1} ${item.unidade || "un"})`);

  const escopoPartes = [
    porta ? "Fornecimento e condições da porta automática conforme a apuração desta proposta." : "",
    detalhePorta,
    extrasAcabamento(acabamento).length ? `Inclui ${extrasAcabamento(acabamento).join(", ")}.` : "",
    bom.length ? `Composição: ${bom.join("; ")}.` : "",
  ].filter(Boolean);

  const itensLivres = Array.isArray(dados.itens) ? (dados.itens as ItemLivre[]) : [];
  const itens = porta
    ? [
        {
          descricao: tituloBase,
          detalhe: detalhePorta,
          unidade: "un",
          quantidade: 1,
          valorUnitario: valorFinal,
        },
      ]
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
