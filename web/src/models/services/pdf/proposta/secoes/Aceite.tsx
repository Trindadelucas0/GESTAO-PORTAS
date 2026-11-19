import { Text, View } from "@react-pdf/renderer";
import { FONTES, NEUTROS, type CoresTema, type Metricas } from "../tema";
import { TEXTOS } from "../textos";
import type { DadosPdfProposta } from "../tipos";
import { TituloSecao } from "./comum";

export function Aceite({ dados, cores, m }: { dados: DadosPdfProposta; cores: CoresTema; m: Metricas }) {
  const { espacos: ESPACOS, tamanhos: TAMANHOS } = m;
  const local = dados.empresa.municipio
    ? `${dados.empresa.municipio}, ____ / ____ / ________`
    : TEXTOS.localData;

  return (
    <View style={{ marginTop: ESPACOS.entreSecoes }}>
      <TituloSecao texto={TEXTOS.secaoAceite} cores={cores} m={m} />
      <View style={{ flexDirection: "row", alignItems: "flex-start" }}>
        <View style={{ flex: 1.4, paddingRight: 12 }}>
          <Text style={{ fontSize: TAMANHOS.pequeno, color: NEUTROS.textoSuave, lineHeight: 1.32 }}>
            {TEXTOS.textoAceite}
          </Text>
          <Text style={{ fontSize: TAMANHOS.minimo, color: NEUTROS.textoFraco, marginTop: ESPACOS.folgaAssinatura }}>
            {local}
          </Text>
        </View>
        <Assinatura titulo={TEXTOS.assinaturaEmpresa} nome={dados.empresa.nome} cores={cores} m={m} />
        <View style={{ width: 14 }} />
        <Assinatura titulo={TEXTOS.assinaturaCliente} nome={dados.cliente.nome} cores={cores} m={m} />
      </View>
    </View>
  );
}

function Assinatura({
  titulo,
  nome,
  cores,
  m,
}: {
  titulo: string;
  nome: string;
  cores: CoresTema;
  m: Metricas;
}) {
  const { tamanhos: TAMANHOS } = m;
  return (
    <View style={{ flex: 1, paddingTop: 2 }}>
      <View style={{ height: 0.8, backgroundColor: cores.escuro }} />
      <Text style={{ fontSize: TAMANHOS.pequeno, fontFamily: FONTES.negrito, color: NEUTROS.texto, marginTop: 3 }}>
        {nome}
      </Text>
      <Text style={{ fontSize: TAMANHOS.minimo, color: NEUTROS.textoFraco, marginTop: 1 }}>{titulo}</Text>
    </View>
  );
}
