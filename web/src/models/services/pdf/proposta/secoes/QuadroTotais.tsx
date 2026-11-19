import { Text, View } from "@react-pdf/renderer";
import { moeda } from "@/models/services/documento/formato";
import { valorPorExtenso } from "@/models/services/documento/extenso";
import { FONTES, NEUTROS, type CoresTema, type Metricas } from "../tema";
import { TEXTOS } from "../textos";
import type { DadosPdfProposta } from "../tipos";

export function QuadroTotais({ dados, cores, m }: { dados: DadosPdfProposta; cores: CoresTema; m: Metricas }) {
  const { espacos: ESPACOS, tamanhos: TAMANHOS } = m;
  const temDesconto = dados.desconto > 0;

  return (
    <View style={{ marginTop: 6, flexDirection: "row", justifyContent: "flex-end" }}>
      <View style={{ width: 250 }}>
        {temDesconto ? (
          <>
            <Linha rotulo={TEXTOS.subtotal} valor={moeda(dados.subtotal)} m={m} />
            <Linha
              rotulo={dados.descontoRotulo ? `${TEXTOS.desconto} (${dados.descontoRotulo})` : TEXTOS.desconto}
              valor={`- ${moeda(dados.desconto)}`}
              cor={NEUTROS.desconto}
              m={m}
            />
          </>
        ) : null}

        <View
          style={{
            marginTop: temDesconto ? 4 : 0,
            backgroundColor: cores.principal,
            borderRadius: ESPACOS.raio,
            paddingVertical: 6,
            paddingHorizontal: 10,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <Text
            style={{
              color: cores.sobrePrincipalSuave,
              fontFamily: FONTES.negrito,
              fontSize: TAMANHOS.minimo,
              letterSpacing: 0.6,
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
            marginTop: 2,
            fontSize: TAMANHOS.minimo,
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

function Linha({ rotulo, valor, cor, m }: { rotulo: string; valor: string; cor?: string; m: Metricas }) {
  return (
    <View
      style={{
        flexDirection: "row",
        justifyContent: "space-between",
        paddingVertical: 2,
        paddingHorizontal: 10,
        borderBottomWidth: 0.4,
        borderBottomColor: NEUTROS.borda,
      }}
    >
      <Text style={{ fontSize: m.tamanhos.corpo, color: NEUTROS.textoSuave }}>{rotulo}</Text>
      <Text style={{ fontSize: m.tamanhos.corpo, color: cor ?? NEUTROS.texto, fontFamily: FONTES.negrito }}>{valor}</Text>
    </View>
  );
}
