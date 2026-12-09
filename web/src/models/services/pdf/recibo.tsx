import { createElement } from "react";
import { Document, Image, Page, StyleSheet, Text, View, renderToBuffer } from "@react-pdf/renderer";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { valorPorExtenso } from "@/models/services/documento/extenso";
import type { DadosRecibo } from "@/models/services/recibos";

const css = StyleSheet.create({ page: { padding: 42, fontFamily: "Helvetica", fontSize: 10, color: "#263238" }, header: { borderBottomWidth: 2, paddingBottom: 16, marginBottom: 25 }, title: { fontSize: 22, fontWeight: 700, marginBottom: 6 }, company: { fontSize: 14, fontWeight: 700 }, muted: { color: "#64748b", marginTop: 4 }, section: { marginBottom: 17 }, label: { fontSize: 9, color: "#64748b", marginBottom: 5 }, value: { fontSize: 11 }, total: { padding: 18, backgroundColor: "#f1f5f9", marginVertical: 18 }, big: { fontSize: 22, fontWeight: 700 }, row: { flexDirection: "row", justifyContent: "space-between", marginBottom: 7 }, footer: { marginTop: 35, paddingTop: 12, borderTopWidth: 1, borderColor: "#cbd5e1", color: "#64748b", fontSize: 8 }, logo: { maxWidth: 125, maxHeight: 55, objectFit: "contain", marginBottom: 10 } });
const moeda = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

function PaginaRecibo({ dados, previa, cancelado, logo }: { dados: DadosRecibo; previa: boolean; cancelado: boolean; logo?: string }) {
  return <Document><Page size="A4" style={css.page}>
    <View style={{ ...css.header, borderBottomColor: dados.corTema }}>
      {logo ? <Image src={logo} style={css.logo} /> : null}
      <Text style={css.company}>{dados.empresa.nome || "Empresa não informada"}</Text>
      <Text style={css.muted}>{[dados.empresa.cnpj, dados.empresa.endereco, dados.empresa.telefone, dados.empresa.email].filter(Boolean).join(" · ")}</Text>
    </View>
    <Text style={{ ...css.title, color: dados.corTema }}>{cancelado ? "RECIBO CANCELADO" : previa ? "PRÉVIA DO RECIBO" : "RECIBO"}</Text>
    <Text style={css.muted}>Nº {dados.numero ? String(dados.numero).padStart(6, "0") : "a atribuir"} · Recebido em {new Date(dados.pagoEm).toLocaleDateString("pt-BR", { timeZone: "UTC" })}</Text>
    <View style={{ ...css.section, marginTop: 28 }}><Text style={css.label}>RECEBEMOS DE</Text><Text style={css.value}>{dados.pagador.nome || "Pagador não informado"}</Text><Text style={css.muted}>{[dados.pagador.documento, dados.pagador.endereco, dados.pagador.telefone, dados.pagador.email].filter(Boolean).join(" · ")}</Text></View>
    <View style={css.total}><Text style={css.label}>VALOR RECEBIDO</Text><Text style={css.big}>{moeda(dados.valor)}</Text><Text style={css.muted}>{valorPorExtenso(dados.valor)}</Text></View>
    <View style={css.section}><Text style={css.label}>REFERENTE A</Text><Text style={css.value}>{dados.descricao}</Text>{dados.referencia ? <Text style={css.muted}>{dados.referencia}</Text> : null}</View>
    <View style={css.section}><Text style={css.label}>PAGAMENTO</Text>{dados.partes.map((p, i) => <View key={i} style={css.row}><Text>{p.forma}</Text><Text>{moeda(p.valor)}</Text></View>)}<Text style={css.muted}>{dados.quitado ? "Quitação do título" : "Pagamento parcial do título"}</Text></View>
    {dados.observacoes ? <View style={css.section}><Text style={css.label}>OBSERVAÇÕES</Text><Text>{dados.observacoes}</Text></View> : null}
    <View style={css.footer}><Text>Operação de recebimento: {dados.operacaoId}</Text><Text>Gerado por GP Portas</Text>{cancelado ? <Text>Este documento perdeu a validade após o estorno do recebimento.</Text> : null}</View>
  </Page></Document>;
}

export async function pdfRecibo(dados: DadosRecibo, previa: boolean, cancelado = false): Promise<Buffer> {
  let logo: string | undefined;
  if (/^\/uploads\/[\w./-]+$/.test(dados.empresa.logoUrl) && !dados.empresa.logoUrl.includes("..")) {
    try {
      const arquivo = await readFile(path.join(process.cwd(), "public", dados.empresa.logoUrl));
      logo = `data:${dados.empresa.logoUrl.toLowerCase().endsWith(".png") ? "image/png" : "image/jpeg"};base64,${arquivo.toString("base64")}`;
    } catch { /* A empresa pode ter trocado o arquivo da logo. */ }
  }
  return Buffer.from(await renderToBuffer(createElement(PaginaRecibo, { dados, previa, cancelado, logo }) as never));
}
