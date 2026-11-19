import { Image, Text, View } from "@react-pdf/renderer";
import { dataBr, documento, numeroProposta, telefone } from "@/models/services/documento/formato";
import { ESPACOS, FONTES, TAMANHOS, type CoresTema } from "../tema";
import { TEXTOS } from "../textos";
import type { DadosPdfProposta } from "../tipos";

export function Cabecalho({ dados, cores }: { dados: DadosPdfProposta; cores: CoresTema }) {
  const { empresa } = dados;
  const contatos = [
    empresa.cnpj ? `CNPJ ${documento(empresa.cnpj)}` : null,
    empresa.telefone ? telefone(empresa.telefone) : null,
    empresa.email,
  ].filter(Boolean);

  return (
    <View>
      <View
        style={{
          marginTop: -ESPACOS.margemTopo,
          marginHorizontal: -ESPACOS.margemLateral,
          height: ESPACOS.alturaFaixaTopo,
          backgroundColor: cores.principal,
          paddingHorizontal: ESPACOS.margemLateral,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <View
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 0,
            height: 5,
            backgroundColor: cores.escuro,
          }}
        />

        <View style={{ flexDirection: "row", alignItems: "center", flex: 1, paddingRight: 16 }}>
          {empresa.logo ? (
            <View
              style={{
                width: 64,
                height: 64,
                backgroundColor: "#ffffff",
                borderRadius: 8,
                padding: 6,
                marginRight: 14,
                justifyContent: "center",
                alignItems: "center",
              }}
            >
              <Image src={empresa.logo} style={{ maxWidth: 52, maxHeight: 52, objectFit: "contain" }} />
            </View>
          ) : (
            <View
              style={{
                width: 52,
                height: 52,
                borderRadius: 26,
                backgroundColor: cores.escuro,
                marginRight: 14,
                justifyContent: "center",
                alignItems: "center",
              }}
            >
              <Text style={{ color: "#ffffff", fontFamily: FONTES.negrito, fontSize: 16 }}>
                {iniciais(empresa.nome)}
              </Text>
            </View>
          )}

          <View style={{ flex: 1 }}>
            <Text style={{ color: cores.sobrePrincipal, fontFamily: FONTES.negrito, fontSize: TAMANHOS.subtitulo + 1 }}>
              {empresa.nome}
            </Text>
            {empresa.razaoSocial !== empresa.nome ? (
              <Text style={{ color: cores.sobrePrincipalSuave, fontSize: TAMANHOS.pequeno, marginTop: 2 }}>
                {empresa.razaoSocial}
              </Text>
            ) : null}
            {contatos.length ? (
              <Text style={{ color: cores.sobrePrincipalSuave, fontSize: TAMANHOS.pequeno, marginTop: 4 }}>
                {contatos.join("   •   ")}
              </Text>
            ) : null}
            {empresa.endereco ? (
              <Text style={{ color: cores.sobrePrincipalSuave, fontSize: TAMANHOS.minimo + 0.5, marginTop: 2 }}>
                {empresa.endereco}
              </Text>
            ) : null}
          </View>
        </View>

        <View style={{ alignItems: "flex-end" }}>
          <Text
            style={{
              color: cores.sobrePrincipalSuave,
              fontFamily: FONTES.negrito,
              fontSize: TAMANHOS.minimo + 0.5,
              letterSpacing: 1.4,
            }}
          >
            {TEXTOS.rotuloDocumento}
          </Text>
          <Text
            style={{
              color: cores.sobrePrincipal,
              fontFamily: FONTES.negrito,
              fontSize: TAMANHOS.numeroProposta,
              marginTop: 3,
            }}
          >
            {dados.numero ? `${TEXTOS.numero} ${numeroProposta(dados.numero)}` : TEXTOS.rascunho}
          </Text>
        </View>
      </View>

      <View
        style={{
          flexDirection: "row",
          marginTop: 14,
          borderWidth: 1,
          borderColor: cores.claro,
          borderRadius: ESPACOS.raio,
          backgroundColor: cores.clarissimo,
        }}
      >
        <Metadado rotulo={TEXTOS.emissao} valor={dataBr(dados.dataEmissao)} cores={cores} />
        <Metadado rotulo={TEXTOS.validaAte} valor={dataBr(dados.validaAte)} cores={cores} separador />
        <Metadado rotulo={TEXTOS.responsavel} valor={dados.responsavel ?? "—"} cores={cores} separador largo />
      </View>
    </View>
  );
}

function Metadado({
  rotulo,
  valor,
  cores,
  separador,
  largo,
}: {
  rotulo: string;
  valor: string;
  cores: CoresTema;
  separador?: boolean;
  largo?: boolean;
}) {
  return (
    <View
      style={{
        flex: largo ? 1.6 : 1,
        paddingVertical: 8,
        paddingHorizontal: 12,
        borderLeftWidth: separador ? 1 : 0,
        borderLeftColor: cores.claro,
      }}
    >
      <Text style={{ fontSize: TAMANHOS.minimo, color: cores.escuro, letterSpacing: 0.6 }}>{rotulo.toUpperCase()}</Text>
      <Text style={{ fontSize: TAMANHOS.destaque - 0.5, fontFamily: FONTES.negrito, color: "#111827", marginTop: 2 }}>
        {valor}
      </Text>
    </View>
  );
}

function iniciais(nome: string): string {
  const palavras = nome.trim().split(/\s+/).filter(Boolean);
  if (palavras.length === 0) return "GP";
  const primeira = palavras[0][0] ?? "";
  const ultima = palavras.length > 1 ? (palavras[palavras.length - 1][0] ?? "") : "";
  return (primeira + ultima).toUpperCase();
}
