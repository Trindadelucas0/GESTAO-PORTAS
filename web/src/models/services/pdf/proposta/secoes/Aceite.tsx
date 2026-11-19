import { Text, View } from "@react-pdf/renderer";
import { ESPACOS, FONTES, NEUTROS, TAMANHOS, type CoresTema } from "../tema";
import { TEXTOS } from "../textos";
import type { DadosPdfProposta } from "../tipos";
import { TituloSecao } from "./comum";

export function Aceite({ dados, cores }: { dados: DadosPdfProposta; cores: CoresTema }) {
  return (
    <View style={{ marginTop: ESPACOS.entreSecoes + 4 }} wrap={false}>
      <TituloSecao texto={TEXTOS.secaoAceite} cores={cores} />
      <Text style={{ fontSize: TAMANHOS.pequeno + 0.5, color: NEUTROS.textoSuave, lineHeight: 1.5 }}>{TEXTOS.textoAceite}</Text>

      <View style={{ flexDirection: "row", marginTop: 38 }}>
        <Assinatura titulo={TEXTOS.assinaturaEmpresa} nome={dados.empresa.nome} cores={cores} />
        <View style={{ width: 36 }} />
        <Assinatura titulo={TEXTOS.assinaturaCliente} nome={dados.cliente.nome} cores={cores} />
      </View>

      <Text style={{ fontSize: TAMANHOS.pequeno, color: NEUTROS.textoFraco, marginTop: 18 }}>
        {dados.empresa.municipio ? `${dados.empresa.municipio}, ____ de ______________ de ________` : TEXTOS.localData}
      </Text>
    </View>
  );
}

function Assinatura({ titulo, nome, cores }: { titulo: string; nome: string; cores: CoresTema }) {
  return (
    <View style={{ flex: 1 }}>
      <View style={{ height: 1, backgroundColor: cores.escuro }} />
      <Text style={{ fontSize: TAMANHOS.corpo, fontFamily: FONTES.negrito, color: NEUTROS.texto, marginTop: 5 }}>{nome}</Text>
      <Text style={{ fontSize: TAMANHOS.minimo + 0.5, color: NEUTROS.textoFraco, marginTop: 1 }}>{titulo}</Text>
    </View>
  );
}
