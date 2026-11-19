import { Document, Font, Page, Text, View } from "@react-pdf/renderer";
import { numeroProposta } from "@/models/services/documento/formato";
import { coresDoTema, ESPACOS, FONTES, NEUTROS, TAMANHOS } from "./tema";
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

Font.registerHyphenationCallback((palavra) => [palavra]);

export function DocumentoProposta({ dados }: { dados: DadosPdfProposta }) {
  const cores = coresDoTema(dados.corTema);
  const titulo = `${TEXTOS.rotuloDocumento} ${dados.numero ? numeroProposta(dados.numero) : ""} - ${dados.cliente.nome}`;

  return (
    <Document title={titulo} author={dados.empresa.nome} subject={dados.titulo} creator={dados.empresa.nome} language="pt-BR">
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
        {dados.previa ? <MarcaPrevia cores={cores} /> : null}
        <CabecalhoContinuacao dados={dados} cores={cores} />
        <Cabecalho dados={dados} cores={cores} />
        <BlocoCliente dados={dados} cores={cores} />

        <View style={{ marginTop: ESPACOS.entreSecoes + 2 }}>
          <Text style={{ fontSize: TAMANHOS.titulo, fontFamily: FONTES.negrito, color: cores.escuro, lineHeight: 1.2 }}>
            {dados.titulo}
          </Text>
          <View style={{ width: 46, height: 3, backgroundColor: cores.principal, marginTop: 7, marginBottom: 9, borderRadius: 2 }} />
          <Paragrafo texto={dados.introducao?.trim() || TEXTOS.introducaoPadrao} />
        </View>

        {dados.escopo?.trim() ? (
          <Secao>
            <TituloSecao texto={TEXTOS.secaoEscopo} cores={cores} />
            <Paragrafo texto={dados.escopo} />
          </Secao>
        ) : null}

        <Secao>
          <TituloSecao texto={TEXTOS.secaoItens} cores={cores} />
          <TabelaItens itens={dados.itens} cores={cores} />
          <QuadroTotais dados={dados} cores={cores} />
        </Secao>

        <Secao semQuebra>
          <TituloSecao texto={TEXTOS.secaoCondicoes} cores={cores} />
          <Condicoes dados={dados} cores={cores} />
        </Secao>

        {dados.observacoes?.trim() ? (
          <Secao>
            <TituloSecao texto={TEXTOS.secaoObservacoes} cores={cores} />
            <Paragrafo texto={dados.observacoes} />
          </Secao>
        ) : null}

        <Aceite dados={dados} cores={cores} />
        <Rodape dados={dados} cores={cores} />
      </Page>
    </Document>
  );
}
