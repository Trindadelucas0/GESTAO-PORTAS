import { Text, View } from "@react-pdf/renderer";
import { documento, telefone } from "@/models/services/documento/formato";
import { ESPACOS, FONTES, NEUTROS, TAMANHOS, type CoresTema } from "../tema";
import { TEXTOS } from "../textos";
import type { DadosPdfProposta } from "../tipos";

export function BlocoCliente({ dados, cores }: { dados: DadosPdfProposta; cores: CoresTema }) {
  const { cliente } = dados;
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
        borderWidth: 1,
        borderColor: NEUTROS.borda,
      }}
      wrap={false}
    >
      <View
        style={{
          width: 5,
          backgroundColor: cores.principal,
          borderTopLeftRadius: ESPACOS.raio,
          borderBottomLeftRadius: ESPACOS.raio,
        }}
      />
      <View style={{ flex: 1, paddingVertical: 11, paddingHorizontal: 14 }}>
        <Text
          style={{
            fontSize: TAMANHOS.minimo,
            fontFamily: FONTES.negrito,
            letterSpacing: 1.2,
            color: cores.principal,
          }}
        >
          {TEXTOS.preparadoPara}
        </Text>
        <Text style={{ fontSize: TAMANHOS.subtitulo, fontFamily: FONTES.negrito, color: NEUTROS.texto, marginTop: 3 }}>
          {cliente.nome}
        </Text>
        {linhas.length ? (
          <View style={{ flexDirection: "row", flexWrap: "wrap", marginTop: 5 }}>
            {linhas.map(([rotulo, valor]) => (
              <Text key={rotulo} style={{ fontSize: TAMANHOS.pequeno + 0.5, color: NEUTROS.textoSuave, marginRight: 18 }}>
                <Text style={{ color: NEUTROS.textoFraco }}>{rotulo}: </Text>
                {valor}
              </Text>
            ))}
          </View>
        ) : null}
        {cliente.endereco ? (
          <Text style={{ fontSize: TAMANHOS.pequeno + 0.5, color: NEUTROS.textoSuave, marginTop: 3 }}>
            <Text style={{ color: NEUTROS.textoFraco }}>{TEXTOS.endereco}: </Text>
            {cliente.endereco}
          </Text>
        ) : null}
      </View>
    </View>
  );
}
