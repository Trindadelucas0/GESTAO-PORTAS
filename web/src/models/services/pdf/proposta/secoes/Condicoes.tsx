import { Text, View } from "@react-pdf/renderer";
import { dataBr } from "@/models/services/documento/formato";
import { ESPACOS, FONTES, NEUTROS, TAMANHOS, type CoresTema } from "../tema";
import { TEXTOS } from "../textos";
import type { DadosPdfProposta } from "../tipos";

export function Condicoes({ dados, cores }: { dados: DadosPdfProposta; cores: CoresTema }) {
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
    <View style={{ flexDirection: "row" }} wrap={false}>
      {cartoes.map((cartao, indice) => (
        <View
          key={cartao.titulo}
          style={{
            flex: 1,
            marginLeft: indice === 0 ? 0 : 10,
            borderWidth: 1,
            borderColor: NEUTROS.borda,
            borderTopWidth: 3,
            borderTopColor: cores.principal,
            borderRadius: ESPACOS.raio,
            paddingVertical: 9,
            paddingHorizontal: 11,
            backgroundColor: NEUTROS.branco,
          }}
        >
          <Text
            style={{
              fontSize: TAMANHOS.minimo,
              fontFamily: FONTES.negrito,
              color: cores.escuro,
              letterSpacing: 0.6,
            }}
          >
            {cartao.titulo.toUpperCase()}
          </Text>
          <Text style={{ fontSize: TAMANHOS.corpo, color: NEUTROS.texto, marginTop: 4, lineHeight: 1.45 }}>{cartao.texto}</Text>
          {cartao.apoio ? (
            <Text style={{ fontSize: TAMANHOS.minimo + 0.5, color: NEUTROS.textoFraco, marginTop: 3 }}>{cartao.apoio}</Text>
          ) : null}
        </View>
      ))}
    </View>
  );
}
