import { Text, View } from "@react-pdf/renderer";
import { numeroProposta, telefone } from "@/models/services/documento/formato";
import { FONTES, NEUTROS, type CoresTema, type Metricas } from "../tema";
import { TEXTOS } from "../textos";
import type { DadosPdfProposta } from "../tipos";
import { PRODUCT_ATTRIBUTION } from "@/lib/branding";

export function CabecalhoContinuacao({
  dados,
  cores,
  m,
}: {
  dados: DadosPdfProposta;
  cores: CoresTema;
  m: Metricas;
}) {
  const { espacos: ESPACOS, tamanhos: TAMANHOS } = m;
  return (
    <View
      fixed
      style={{ position: "absolute", top: 12, left: ESPACOS.margemLateral, right: ESPACOS.margemLateral }}
      render={({ pageNumber }) =>
        pageNumber > 1 ? (
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
              paddingBottom: 4,
              borderBottomWidth: 1.2,
              borderBottomColor: cores.principal,
            }}
          >
            <Text style={{ fontSize: TAMANHOS.pequeno, fontFamily: FONTES.negrito, color: cores.escuro }}>
              {dados.empresa.nome}
            </Text>
            <Text style={{ fontSize: TAMANHOS.pequeno, color: NEUTROS.textoFraco }}>
              {TEXTOS.rotuloDocumento} {dados.numero ? `${TEXTOS.numero} ${numeroProposta(dados.numero)}` : TEXTOS.rascunho}
              {"  •  "}
              {dados.cliente.nome}
            </Text>
          </View>
        ) : null
      }
    />
  );
}

export function Rodape({ dados, cores, m }: { dados: DadosPdfProposta; cores: CoresTema; m: Metricas }) {
  const { espacos: ESPACOS, tamanhos: TAMANHOS } = m;
  const contato = [dados.empresa.nome, dados.empresa.telefone ? telefone(dados.empresa.telefone) : null, dados.empresa.email]
    .filter(Boolean)
    .join("   •   ");

  return (
    <View
      fixed
      style={{
        position: "absolute",
        bottom: 14,
        left: ESPACOS.margemLateral,
        right: ESPACOS.margemLateral,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingTop: 4,
        borderTopWidth: 0.6,
        borderTopColor: NEUTROS.borda,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", flex: 1, paddingRight: 8 }}>
        <View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: cores.principal, marginRight: 4 }} />
        <Text style={{ fontSize: TAMANHOS.minimo, color: NEUTROS.textoFraco }}>{contato}</Text>
      </View>
      <Text
        style={{
          fontSize: Math.max(5, TAMANHOS.minimo - 0.8),
          color: NEUTROS.textoFraco,
          marginHorizontal: 8,
        }}
      >
        {PRODUCT_ATTRIBUTION}
      </Text>
      <Text
        style={{ fontSize: TAMANHOS.minimo, color: NEUTROS.textoFraco }}
        render={({ pageNumber, totalPages }) => TEXTOS.pagina(pageNumber, totalPages)}
      />
    </View>
  );
}

export function MarcaPrevia({ cores, m }: { cores: CoresTema; m: Metricas }) {
  return (
    <View
      fixed
      style={{
        position: "absolute",
        top: 340,
        left: 0,
        right: 0,
        alignItems: "center",
        transform: "rotate(-30deg)",
      }}
    >
      <Text
        style={{
          fontSize: 64 * m.escala,
          fontFamily: FONTES.negrito,
          color: cores.claro,
          opacity: 0.35,
        }}
      >
        {TEXTOS.rascunho}
      </Text>
    </View>
  );
}
