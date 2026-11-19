import { Text, View } from "@react-pdf/renderer";
import { dataBr } from "@/models/services/documento/formato";
import { FONTES, NEUTROS, type CoresTema, type Metricas } from "../tema";
import { TEXTOS } from "../textos";
import type { DadosPdfProposta } from "../tipos";

export function Condicoes({ dados, cores, m }: { dados: DadosPdfProposta; cores: CoresTema; m: Metricas }) {
  const { espacos: ESPACOS, tamanhos: TAMANHOS } = m;
  const cartoes: Array<{ titulo: string; texto: string; apoio?: string }> = [
    { titulo: TEXTOS.pagamento, texto: dados.condicoesPagamento?.trim() || TEXTOS.aCombinar },
    { titulo: TEXTOS.prazo, texto: dados.prazoExecucao?.trim() || TEXTOS.aCombinar },
    {
      titulo: TEXTOS.validade,
      texto: TEXTOS.dias(dados.validadeDias),
      apoio: `${TEXTOS.validaAte}: ${dataBr(dados.validaAte)}`,
    },
  ];

  return (
    <View style={{ flexDirection: "row" }}>
      {cartoes.map((cartao, indice) => (
        <View
          key={cartao.titulo}
          style={{
            flex: 1,
            marginLeft: indice === 0 ? 0 : 6,
            borderWidth: 0.8,
            borderColor: NEUTROS.borda,
            borderTopWidth: 2.5,
            borderTopColor: cores.principal,
            borderRadius: ESPACOS.raio,
            paddingVertical: ESPACOS.paddingCartao,
            paddingHorizontal: ESPACOS.paddingCartao + 2,
            backgroundColor: NEUTROS.branco,
          }}
        >
          <Text
            style={{
              fontSize: TAMANHOS.minimo,
              fontFamily: FONTES.negrito,
              color: cores.escuro,
              letterSpacing: 0.4,
            }}
          >
            {cartao.titulo.toUpperCase()}
          </Text>
          <Text style={{ fontSize: TAMANHOS.corpo, color: NEUTROS.texto, marginTop: 2, lineHeight: 1.28 }}>
            {cartao.texto}
          </Text>
          {cartao.apoio ? (
            <Text style={{ fontSize: TAMANHOS.minimo, color: NEUTROS.textoFraco, marginTop: 2 }}>{cartao.apoio}</Text>
          ) : null}
        </View>
      ))}
    </View>
  );
}
