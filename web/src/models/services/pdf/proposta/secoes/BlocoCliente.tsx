import { Text, View } from "@react-pdf/renderer";
import { documento, telefone } from "@/models/services/documento/formato";
import { FONTES, NEUTROS, type CoresTema, type Metricas } from "../tema";
import { TEXTOS } from "../textos";
import type { DadosPdfProposta } from "../tipos";

export function BlocoCliente({ dados, cores, m }: { dados: DadosPdfProposta; cores: CoresTema; m: Metricas }) {
  const { cliente } = dados;
  const { espacos: ESPACOS, tamanhos: TAMANHOS } = m;
  const linhas: Array<[string, string]> = [];
  if (cliente.documento) linhas.push([TEXTOS.documento, documento(cliente.documento)]);
  if (cliente.email) linhas.push([TEXTOS.email, cliente.email]);
  if (cliente.telefone) linhas.push([TEXTOS.telefone, telefone(cliente.telefone)]);

  return (
    <View
      style={{
        marginTop: ESPACOS.entreSecoes,
        flexDirection: "row",
        backgroundColor: NEUTROS.fundoSuave,
        borderRadius: ESPACOS.raio,
        borderWidth: 0.8,
        borderColor: NEUTROS.borda,
      }}
    >
      <View
        style={{
          width: 4,
          backgroundColor: cores.principal,
          borderTopLeftRadius: ESPACOS.raio,
          borderBottomLeftRadius: ESPACOS.raio,
        }}
      />
      <View style={{ flex: 1, paddingVertical: 6, paddingHorizontal: 10 }}>
        <Text
          style={{
            fontSize: TAMANHOS.minimo,
            fontFamily: FONTES.negrito,
            letterSpacing: 0.8,
            color: cores.principal,
          }}
        >
          {TEXTOS.preparadoPara}
        </Text>
        <Text style={{ fontSize: TAMANHOS.subtitulo, fontFamily: FONTES.negrito, color: NEUTROS.texto, marginTop: 1 }}>
          {cliente.nome}
        </Text>
        {linhas.length ? (
          <View style={{ flexDirection: "row", flexWrap: "wrap", marginTop: 2 }}>
            {linhas.map(([rotulo, valor]) => (
              <Text key={rotulo} style={{ fontSize: TAMANHOS.pequeno, color: NEUTROS.textoSuave, marginRight: 12 }}>
                <Text style={{ color: NEUTROS.textoFraco }}>{rotulo}: </Text>
                {valor}
              </Text>
            ))}
          </View>
        ) : null}
        {cliente.endereco ? (
          <Text style={{ fontSize: TAMANHOS.pequeno, color: NEUTROS.textoSuave, marginTop: 1 }}>
            <Text style={{ color: NEUTROS.textoFraco }}>{TEXTOS.endereco}: </Text>
            {cliente.endereco}
          </Text>
        ) : null}
      </View>
    </View>
  );
}
