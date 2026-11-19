import { Text, View } from "@react-pdf/renderer";
import { FONTES, NEUTROS, type CoresTema, type Metricas } from "../tema";

export function TituloSecao({ texto, cores, m }: { texto: string; cores: CoresTema; m: Metricas }) {
  const { tamanhos: TAMANHOS } = m;
  return (
    <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 4 }}>
      <View style={{ width: 3, height: 9, backgroundColor: cores.principal, borderRadius: 2 }} />
      <Text
        style={{
          marginLeft: 5,
          fontFamily: FONTES.negrito,
          fontSize: TAMANHOS.pequeno,
          letterSpacing: 0.8,
          color: cores.escuro,
        }}
      >
        {texto}
      </Text>
      <View style={{ flex: 1, height: 0.6, marginLeft: 6, backgroundColor: cores.claro }} />
    </View>
  );
}

export function Paragrafo({
  texto,
  cor = NEUTROS.textoSuave,
  m,
}: {
  texto: string;
  cor?: string;
  m: Metricas;
}) {
  return (
    <Text style={{ fontSize: m.tamanhos.corpo, lineHeight: 1.32, color: cor }}>{texto.trim()}</Text>
  );
}

export function Secao({ children, m }: { children: React.ReactNode; m: Metricas }) {
  return <View style={{ marginTop: m.espacos.entreSecoes }}>{children}</View>;
}
