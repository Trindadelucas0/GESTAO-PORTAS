import { Text, View } from "@react-pdf/renderer";
import { numeroProposta, telefone } from "@/models/services/documento/formato";
import { ESPACOS, FONTES, NEUTROS, TAMANHOS, type CoresTema } from "../tema";
import { TEXTOS } from "../textos";
import type { DadosPdfProposta } from "../tipos";

export function CabecalhoContinuacao({ dados, cores }: { dados: DadosPdfProposta; cores: CoresTema }) {
  return (
    <View
      fixed
      style={{ position: "absolute", top: 20, left: ESPACOS.margemLateral, right: ESPACOS.margemLateral }}
      render={({ pageNumber }) =>
        pageNumber > 1 ? (
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
              paddingBottom: 6,
              borderBottomWidth: 1.5,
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

export function Rodape({ dados, cores }: { dados: DadosPdfProposta; cores: CoresTema }) {
  const contato = [dados.empresa.nome, dados.empresa.telefone ? telefone(dados.empresa.telefone) : null, dados.empresa.email]
    .filter(Boolean)
    .join("   •   ");

  return (
    <View
      fixed
      style={{
        position: "absolute",
        bottom: 24,
        left: ESPACOS.margemLateral,
        right: ESPACOS.margemLateral,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingTop: 7,
        borderTopWidth: 1,
        borderTopColor: NEUTROS.borda,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", flex: 1 }}>
        <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: cores.principal, marginRight: 6 }} />
        <Text style={{ fontSize: TAMANHOS.minimo, color: NEUTROS.textoFraco }}>{contato}</Text>
      </View>
      <Text
        style={{ fontSize: TAMANHOS.minimo, color: NEUTROS.textoFraco }}
        render={({ pageNumber, totalPages }) => TEXTOS.pagina(pageNumber, totalPages)}
      />
    </View>
  );
}

export function MarcaPrevia({ cores }: { cores: CoresTema }) {
  return (
    <View
      fixed
      style={{
        position: "absolute",
        top: 360,
        left: 0,
        right: 0,
        alignItems: "center",
        transform: "rotate(-30deg)",
      }}
    >
      <Text style={{ fontSize: 90, fontFamily: FONTES.negrito, color: cores.claro, opacity: 0.35 }}>{TEXTOS.rascunho}</Text>
    </View>
  );
}
