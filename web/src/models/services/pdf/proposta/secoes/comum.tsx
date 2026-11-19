import { Text, View } from "@react-pdf/renderer";
import { ESPACOS, FONTES, NEUTROS, TAMANHOS, type CoresTema } from "../tema";

export function TituloSecao({ texto, cores }: { texto: string; cores: CoresTema }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 8 }} minPresenceAhead={40}>
      <View style={{ width: 4, height: 12, backgroundColor: cores.principal, borderRadius: 2 }} />
      <Text
        style={{
          marginLeft: 7,
          fontFamily: FONTES.negrito,
          fontSize: TAMANHOS.pequeno,
          letterSpacing: 1.2,
          color: cores.escuro,
        }}
      >
        {texto}
      </Text>
      <View style={{ flex: 1, height: 1, marginLeft: 8, backgroundColor: cores.claro }} />
    </View>
  );
}

export function Paragrafo({ texto, cor = NEUTROS.textoSuave }: { texto: string; cor?: string }) {
  return <Text style={{ fontSize: TAMANHOS.corpo, lineHeight: 1.55, color: cor }}>{texto.trim()}</Text>;
}

export function Secao({ children, semQuebra }: { children: React.ReactNode; semQuebra?: boolean }) {
  return (
    <View style={{ marginTop: ESPACOS.entreSecoes }} wrap={!semQuebra}>
      {children}
    </View>
  );
}
