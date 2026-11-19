import { Image, Text, View } from "@react-pdf/renderer";
import { dataBr, documento, numeroProposta, telefone } from "@/models/services/documento/formato";
import { FONTES, type CoresTema, type Metricas } from "../tema";
import { TEXTOS } from "../textos";
import type { DadosPdfProposta } from "../tipos";

export function Cabecalho({ dados, cores, m }: { dados: DadosPdfProposta; cores: CoresTema; m: Metricas }) {
  const { empresa } = dados;
  const { espacos: ESPACOS, tamanhos: TAMANHOS } = m;
  const contatos = [
    empresa.cnpj ? `CNPJ ${documento(empresa.cnpj)}` : null,
    empresa.telefone ? telefone(empresa.telefone) : null,
    empresa.email,
  ].filter(Boolean);
  const logo = ESPACOS.logo;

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
            height: 3,
            backgroundColor: cores.escuro,
          }}
        />

        <View style={{ flexDirection: "row", alignItems: "center", flex: 1, paddingRight: 10 }}>
          {empresa.logo ? (
            <View
              style={{
                width: logo,
                height: logo,
                backgroundColor: "#ffffff",
                borderRadius: 6,
                padding: 4,
                marginRight: 8,
                justifyContent: "center",
                alignItems: "center",
              }}
            >
              <Image src={empresa.logo} style={{ maxWidth: logo - 8, maxHeight: logo - 8, objectFit: "contain" }} />
            </View>
          ) : (
            <View
              style={{
                width: logo * 0.85,
                height: logo * 0.85,
                borderRadius: logo,
                backgroundColor: cores.escuro,
                marginRight: 8,
                justifyContent: "center",
                alignItems: "center",
              }}
            >
              <Text style={{ color: "#ffffff", fontFamily: FONTES.negrito, fontSize: TAMANHOS.destaque }}>
                {iniciais(empresa.nome)}
              </Text>
            </View>
          )}

          <View style={{ flex: 1 }}>
            <Text style={{ color: cores.sobrePrincipal, fontFamily: FONTES.negrito, fontSize: TAMANHOS.subtitulo }}>
              {empresa.nome}
            </Text>
            {empresa.razaoSocial !== empresa.nome ? (
              <Text style={{ color: cores.sobrePrincipalSuave, fontSize: TAMANHOS.minimo, marginTop: 1 }}>
                {empresa.razaoSocial}
              </Text>
            ) : null}
            {contatos.length ? (
              <Text style={{ color: cores.sobrePrincipalSuave, fontSize: TAMANHOS.minimo, marginTop: 2 }}>
                {contatos.join("   •   ")}
              </Text>
            ) : null}
            {empresa.endereco ? (
              <Text style={{ color: cores.sobrePrincipalSuave, fontSize: TAMANHOS.minimo, marginTop: 1 }}>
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
              fontSize: TAMANHOS.minimo,
              letterSpacing: 0.8,
            }}
          >
            {TEXTOS.rotuloDocumento}
          </Text>
          <Text
            style={{
              color: cores.sobrePrincipal,
              fontFamily: FONTES.negrito,
              fontSize: TAMANHOS.numeroProposta,
              marginTop: 1,
            }}
          >
            {dados.numero ? `${TEXTOS.numero} ${numeroProposta(dados.numero)}` : TEXTOS.rascunho}
          </Text>
        </View>
      </View>

      <View
        style={{
          flexDirection: "row",
          marginTop: 6,
          borderWidth: 0.8,
          borderColor: cores.claro,
          borderRadius: ESPACOS.raio,
          backgroundColor: cores.clarissimo,
        }}
      >
        <Metadado rotulo={TEXTOS.emissao} valor={dataBr(dados.dataEmissao)} cores={cores} m={m} />
        <Metadado rotulo={TEXTOS.validaAte} valor={dataBr(dados.validaAte)} cores={cores} m={m} separador />
        <Metadado rotulo={TEXTOS.responsavel} valor={dados.responsavel ?? "—"} cores={cores} m={m} separador largo />
      </View>
    </View>
  );
}

function Metadado({
  rotulo,
  valor,
  cores,
  m,
  separador,
  largo,
}: {
  rotulo: string;
  valor: string;
  cores: CoresTema;
  m: Metricas;
  separador?: boolean;
  largo?: boolean;
}) {
  const { tamanhos: TAMANHOS } = m;
  return (
    <View
      style={{
        flex: largo ? 1.6 : 1,
        paddingVertical: 4,
        paddingHorizontal: 8,
        borderLeftWidth: separador ? 0.8 : 0,
        borderLeftColor: cores.claro,
      }}
    >
      <Text style={{ fontSize: TAMANHOS.minimo, color: cores.escuro, letterSpacing: 0.4 }}>{rotulo.toUpperCase()}</Text>
      <Text style={{ fontSize: TAMANHOS.destaque - 0.5, fontFamily: FONTES.negrito, color: "#111827", marginTop: 1 }}>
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
