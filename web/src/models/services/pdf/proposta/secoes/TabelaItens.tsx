import { Text, View } from "@react-pdf/renderer";
import { moeda } from "@/models/services/documento/formato";
import { ESPACOS, FONTES, NEUTROS, TAMANHOS, type CoresTema } from "../tema";
import { TEXTOS } from "../textos";
import type { ItemPdf } from "../tipos";

const COLUNAS = {
  item: 0.45,
  descricao: 4.6,
  unidade: 0.7,
  quantidade: 0.9,
  unitario: 1.55,
  total: 1.65,
};

function quantidadeFormatada(valor: number): string {
  return valor.toLocaleString("pt-BR", { maximumFractionDigits: 4 });
}

export function TabelaItens({ itens, cores }: { itens: ItemPdf[]; cores: CoresTema }) {
  const celulaCabecalho = {
    fontFamily: FONTES.negrito,
    fontSize: TAMANHOS.pequeno,
    color: cores.sobrePrincipal,
  };

  return (
    <View style={{ borderRadius: ESPACOS.raio, borderWidth: 1, borderColor: cores.claro }}>
      <View
        style={{
          flexDirection: "row",
          backgroundColor: cores.principal,
          paddingVertical: 7,
          paddingHorizontal: 8,
          borderTopLeftRadius: ESPACOS.raio - 1,
          borderTopRightRadius: ESPACOS.raio - 1,
        }}
      >
        <Text style={[celulaCabecalho, { flex: COLUNAS.item }]}>{TEXTOS.colunaItem}</Text>
        <Text style={[celulaCabecalho, { flex: COLUNAS.descricao }]}>{TEXTOS.colunaDescricao}</Text>
        <Text style={[celulaCabecalho, { flex: COLUNAS.unidade, textAlign: "center" }]}>{TEXTOS.colunaUnidade}</Text>
        <Text style={[celulaCabecalho, { flex: COLUNAS.quantidade, textAlign: "right" }]}>{TEXTOS.colunaQuantidade}</Text>
        <Text style={[celulaCabecalho, { flex: COLUNAS.unitario, textAlign: "right" }]}>{TEXTOS.colunaUnitario}</Text>
        <Text style={[celulaCabecalho, { flex: COLUNAS.total, textAlign: "right" }]}>{TEXTOS.colunaTotal}</Text>
      </View>

      {itens.map((item, indice) => (
        <View
          key={`${item.posicao}-${indice}`}
          wrap={false}
          style={{
            flexDirection: "row",
            alignItems: "flex-start",
            paddingVertical: 7,
            paddingHorizontal: 8,
            backgroundColor: indice % 2 === 1 ? cores.zebra : NEUTROS.branco,
            borderTopWidth: indice === 0 ? 0 : 0.5,
            borderTopColor: NEUTROS.borda,
          }}
        >
          <Text style={{ flex: COLUNAS.item, fontSize: TAMANHOS.pequeno, color: cores.principal, fontFamily: FONTES.negrito }}>
            {String(item.posicao).padStart(2, "0")}
          </Text>
          <View style={{ flex: COLUNAS.descricao, paddingRight: 8 }}>
            <Text style={{ fontSize: TAMANHOS.corpo, fontFamily: FONTES.negrito, color: NEUTROS.texto }}>{item.descricao}</Text>
            {item.detalhe ? (
              <Text style={{ fontSize: TAMANHOS.pequeno, color: NEUTROS.textoFraco, marginTop: 2, lineHeight: 1.4 }}>
                {item.detalhe}
              </Text>
            ) : null}
          </View>
          <Text style={{ flex: COLUNAS.unidade, fontSize: TAMANHOS.pequeno + 0.5, textAlign: "center", color: NEUTROS.textoSuave }}>
            {item.unidade}
          </Text>
          <Text style={{ flex: COLUNAS.quantidade, fontSize: TAMANHOS.pequeno + 0.5, textAlign: "right", color: NEUTROS.textoSuave }}>
            {quantidadeFormatada(item.quantidade)}
          </Text>
          <Text style={{ flex: COLUNAS.unitario, fontSize: TAMANHOS.pequeno + 0.5, textAlign: "right", color: NEUTROS.textoSuave }}>
            {moeda(item.valorUnitario)}
          </Text>
          <Text
            style={{
              flex: COLUNAS.total,
              fontSize: TAMANHOS.corpo,
              textAlign: "right",
              fontFamily: FONTES.negrito,
              color: NEUTROS.texto,
            }}
          >
            {moeda(item.total)}
          </Text>
        </View>
      ))}
    </View>
  );
}
