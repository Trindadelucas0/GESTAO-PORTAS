import { Text, View } from "@react-pdf/renderer";
import { moeda } from "@/models/services/documento/formato";
import { valorPorExtenso } from "@/models/services/documento/extenso";
import { ESPACOS, FONTES, NEUTROS, TAMANHOS, type CoresTema } from "../tema";
import { TEXTOS } from "../textos";
import type { DadosPdfProposta } from "../tipos";

export function QuadroTotais({ dados, cores }: { dados: DadosPdfProposta; cores: CoresTema }) {
  const temDesconto = dados.desconto > 0;

  return (
    <View style={{ marginTop: 12, flexDirection: "row", justifyContent: "flex-end" }} wrap={false}>
      <View style={{ width: 270 }}>
        {temDesconto ? (
          <>
            <Linha rotulo={TEXTOS.subtotal} valor={moeda(dados.subtotal)} />
            <Linha
              rotulo={dados.descontoRotulo ? `${TEXTOS.desconto} (${dados.descontoRotulo})` : TEXTOS.desconto}
              valor={`- ${moeda(dados.desconto)}`}
              cor={NEUTROS.desconto}
            />
          </>
        ) : null}

        <View
          style={{
            marginTop: temDesconto ? 6 : 0,
            backgroundColor: cores.principal,
            borderRadius: ESPACOS.raio,
            paddingVertical: 10,
            paddingHorizontal: 14,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <Text
            style={{
              color: cores.sobrePrincipalSuave,
              fontFamily: FONTES.negrito,
              fontSize: TAMANHOS.pequeno,
              letterSpacing: 1,
            }}
          >
            {TEXTOS.total}
          </Text>
          <Text style={{ color: cores.sobrePrincipal, fontFamily: FONTES.negrito, fontSize: TAMANHOS.total }}>
            {moeda(dados.total)}
          </Text>
        </View>
        <Text
          style={{
            marginTop: 5,
            fontSize: TAMANHOS.minimo + 0.5,
            fontFamily: FONTES.italico,
            color: NEUTROS.textoFraco,
            textAlign: "right",
          }}
        >
          ({valorPorExtenso(dados.total)})
        </Text>
      </View>
    </View>
  );
}

function Linha({ rotulo, valor, cor }: { rotulo: string; valor: string; cor?: string }) {
  return (
    <View
      style={{
        flexDirection: "row",
        justifyContent: "space-between",
        paddingVertical: 4,
        paddingHorizontal: 14,
        borderBottomWidth: 0.5,
        borderBottomColor: NEUTROS.borda,
      }}
    >
      <Text style={{ fontSize: TAMANHOS.corpo, color: NEUTROS.textoSuave }}>{rotulo}</Text>
      <Text style={{ fontSize: TAMANHOS.corpo, color: cor ?? NEUTROS.texto, fontFamily: FONTES.negrito }}>{valor}</Text>
    </View>
  );
}
