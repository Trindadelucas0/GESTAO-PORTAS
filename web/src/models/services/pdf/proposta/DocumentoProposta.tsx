import { Document, Font, Page, Text, View } from "@react-pdf/renderer";
import { numeroProposta } from "@/models/services/documento/formato";
import { coresDoTema, FONTES, metricas, NEUTROS } from "./tema";
import { TEXTOS } from "./textos";
import type { DadosPdfProposta } from "./tipos";
import { Aceite } from "./secoes/Aceite";
import { BlocoCliente } from "./secoes/BlocoCliente";
import { Cabecalho } from "./secoes/Cabecalho";
import { Paragrafo, Secao, TituloSecao } from "./secoes/comum";
import { Condicoes } from "./secoes/Condicoes";
import { CabecalhoContinuacao, MarcaPrevia, Rodape } from "./secoes/Moldura";
import { QuadroTotais } from "./secoes/QuadroTotais";
import { TabelaItens } from "./secoes/TabelaItens";
import { PRODUCT_NAME } from "@/lib/branding";

Font.registerHyphenationCallback((palavra) => [palavra]);

export function DocumentoProposta({ dados, escala = 1 }: { dados: DadosPdfProposta; escala?: number }) {
  const m = metricas(escala);
  const { espacos: ESPACOS, tamanhos: TAMANHOS } = m;
  const cores = coresDoTema(dados.corTema);
  const titulo = `${TEXTOS.rotuloDocumento} ${dados.numero ? numeroProposta(dados.numero) : ""} - ${dados.cliente.nome}`;

  return (
    <Document title={titulo} author={dados.empresa.nome} subject={dados.titulo} creator={PRODUCT_NAME} language="pt-BR">
      <Page
        size="A4"
        style={{
          paddingTop: ESPACOS.margemTopo,
          paddingBottom: ESPACOS.margemRodape,
          paddingHorizontal: ESPACOS.margemLateral,
          fontFamily: FONTES.normal,
          fontSize: TAMANHOS.corpo,
          color: NEUTROS.texto,
          backgroundColor: NEUTROS.branco,
        }}
      >
        {dados.previa ? <MarcaPrevia cores={cores} m={m} /> : null}
        <CabecalhoContinuacao dados={dados} cores={cores} m={m} />
        <Cabecalho dados={dados} cores={cores} m={m} />
        <BlocoCliente dados={dados} cores={cores} m={m} />

        <View style={{ marginTop: ESPACOS.entreSecoes }}>
          <Text style={{ fontSize: TAMANHOS.titulo, fontFamily: FONTES.negrito, color: cores.escuro, lineHeight: 1.15 }}>
            {dados.titulo}
          </Text>
          <View
            style={{
              width: 32,
              height: 2,
              backgroundColor: cores.principal,
              marginTop: 4,
              marginBottom: 4,
              borderRadius: 1,
            }}
          />
          <Paragrafo texto={dados.introducao?.trim() || TEXTOS.introducaoPadrao} m={m} />
        </View>

        {dados.escopo?.trim() ? (
          <Secao m={m}>
            <TituloSecao texto={TEXTOS.secaoEscopo} cores={cores} m={m} />
            <Paragrafo texto={dados.escopo} m={m} />
          </Secao>
        ) : null}

        <Secao m={m}>
          <TituloSecao texto={TEXTOS.secaoItens} cores={cores} m={m} />
          <TabelaItens itens={dados.itens} cores={cores} m={m} />
          <QuadroTotais dados={dados} cores={cores} m={m} />
        </Secao>

        <Secao m={m}>
          <TituloSecao texto={TEXTOS.secaoCondicoes} cores={cores} m={m} />
          <Condicoes dados={dados} cores={cores} m={m} />
        </Secao>

        {dados.observacoes?.trim() ? (
          <Secao m={m}>
            <TituloSecao texto={TEXTOS.secaoObservacoes} cores={cores} m={m} />
            <Paragrafo texto={dados.observacoes} m={m} />
          </Secao>
        ) : null}

        <Aceite dados={dados} cores={cores} m={m} />
        <Rodape dados={dados} cores={cores} m={m} />
      </Page>
    </Document>
  );
}
