/**
 * PDF simples (jsPDF) mantido como utilitário. A rota
 * `GET /api/propostas/[id]/pdf` usa o gerador em `pdf/proposta`, com tema,
 * condições e aceite. Este arquivo não entra mais nesse fluxo.
 */
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { readFile } from "fs/promises";
import path from "path";

export type PropostaPdfInput = {
  numero: number;
  clienteNome: string;
  clienteTelefone?: string;
  clienteCidade?: string;
  clienteEmail?: string;
  tipo: string;
  status: string;
  valorFinal: number;
  dataEmissao?: Date;
  empresa: {
    nome: string;
    cnpj?: string;
    endereco?: string;
    email?: string;
    telefone?: string;
    whatsapp?: string;
    cidadeEstado?: string;
    logoUrl?: string;
    prazoEntregaPadrao?: string;
    validadePropostaDias?: number;
    descontoAVistaPct?: number;
    condicoesPagamento?: unknown;
    formasPagamento?: unknown;
  };
  logoClienteUrl?: string;
  itens?: { nome: string; qtd: number; unidade?: string; valor?: number }[];
  resumo?: {
    valorFabricacao?: number;
    valorVenda?: number;
    imposto?: number;
    comissao?: number;
    motor?: string;
    eixo?: string;
    area?: number;
  };
  observacoes?: string;
  vendedor?: string;
};

async function loadImageForPdf(
  logoUrl: string | undefined
): Promise<{ data: string; format: "PNG" | "JPEG" } | null> {
  if (!logoUrl) return null;
  try {
    const rel = logoUrl.replace(/^\//, "");
    const full = path.join(process.cwd(), "public", rel);
    const buf = await readFile(full);
    const ext = path.extname(full).toLowerCase();
    const format: "PNG" | "JPEG" = ext === ".jpg" || ext === ".jpeg" ? "JPEG" : "PNG";
    if (ext === ".webp" || ext === ".gif") {
      // jsPDF não embute webp/gif de forma confiável — ignora
      return null;
    }
    const b64 = buf.toString("base64");
    return { data: `data:image/${format.toLowerCase()};base64,${b64}`, format };
  } catch {
    return null;
  }
}

function listAsText(v: unknown): string {
  if (Array.isArray(v)) return v.map(String).join(", ");
  if (typeof v === "string") return v;
  return "";
}

export async function buildPropostaPdf(input: PropostaPdfInput): Promise<Buffer> {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const pageW = doc.internal.pageSize.getWidth();
  const margin = 14;
  let y = 12;

  const logoEmp = await loadImageForPdf(input.empresa.logoUrl);
  const logoCli = await loadImageForPdf(input.logoClienteUrl);

  if (logoEmp) {
    try {
      doc.addImage(logoEmp.data, logoEmp.format, margin, y, 28, 28);
    } catch {
      /* ignore broken image */
    }
  }

  if (logoCli) {
    try {
      doc.addImage(logoCli.data, logoCli.format, pageW - margin - 28, y, 28, 28);
    } catch {
      /* ignore */
    }
  }

  const textX = logoEmp ? margin + 32 : margin;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(180, 83, 9);
  doc.text(input.empresa.nome || "Gestão Portas", textX, y + 8);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(60);
  const empLines = [
    input.empresa.cnpj ? `CNPJ: ${input.empresa.cnpj}` : "",
    [input.empresa.endereco, input.empresa.cidadeEstado].filter(Boolean).join(" — "),
    [input.empresa.telefone, input.empresa.whatsapp ? `WhatsApp ${input.empresa.whatsapp}` : ""]
      .filter(Boolean)
      .join(" · "),
    input.empresa.email || "",
  ].filter(Boolean);
  let ly = y + 14;
  for (const line of empLines) {
    doc.text(line, textX, ly);
    ly += 4.5;
  }

  y = Math.max(y + 34, ly + 4);
  doc.setDrawColor(180, 83, 9);
  doc.setLineWidth(0.6);
  doc.line(margin, y, pageW - margin, y);
  y += 8;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.setTextColor(20);
  doc.text(`Proposta comercial #${input.numero}`, margin, y);
  y += 6;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(70);
  const emissao = (input.dataEmissao || new Date()).toLocaleDateString("pt-BR");
  const validade = input.empresa.validadePropostaDias
    ? `${input.empresa.validadePropostaDias} dias`
    : "—";
  doc.text(`Emissão: ${emissao}  ·  Validade: ${validade}  ·  Status: ${input.status}`, margin, y);
  y += 5;
  doc.text(`Tipo: ${input.tipo}${input.vendedor ? `  ·  Vendedor: ${input.vendedor}` : ""}`, margin, y);
  y += 8;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(180, 83, 9);
  doc.text("Cliente", margin, y);
  y += 5;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(30);
  doc.text(input.clienteNome || "—", margin, y);
  y += 5;
  doc.setFontSize(9);
  doc.setTextColor(70);
  const cliBits = [input.clienteTelefone, input.clienteCidade, input.clienteEmail].filter(Boolean);
  if (cliBits.length) {
    doc.text(cliBits.join(" · "), margin, y);
    y += 6;
  } else {
    y += 2;
  }

  const rows =
    input.itens && input.itens.length > 0
      ? input.itens.map((i) => [
          i.nome,
          `${i.qtd}${i.unidade ? ` ${i.unidade}` : ""}`,
          i.valor != null && i.valor > 0 ? `R$ ${i.valor.toFixed(2)}` : "—",
        ])
      : [["Orçamento consolidado (porta / serviço)", "1", `R$ ${input.valorFinal.toFixed(2)}`]];

  autoTable(doc, {
    startY: y,
    head: [["Descrição", "Qtd", "Valor"]],
    body: rows,
    styles: { fontSize: 9, cellPadding: 2.2 },
    headStyles: { fillColor: [180, 83, 9], textColor: 255 },
    alternateRowStyles: { fillColor: [250, 250, 249] },
    margin: { left: margin, right: margin },
  });

  let finalY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY || y + 20;
  finalY += 8;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(180, 83, 9);
  doc.text("Resumo financeiro", margin, finalY);
  finalY += 6;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(50);
  const resumoLines: string[] = [];
  if (input.resumo?.area != null) resumoLines.push(`Área: ${input.resumo.area.toFixed(2)} m²`);
  if (input.resumo?.motor) resumoLines.push(`Motor: ${input.resumo.motor}`);
  if (input.resumo?.eixo) resumoLines.push(`Eixo: ${input.resumo.eixo}`);
  if (input.resumo?.valorFabricacao != null)
    resumoLines.push(`Fabricação: R$ ${input.resumo.valorFabricacao.toFixed(2)}`);
  if (input.resumo?.valorVenda != null)
    resumoLines.push(`Venda: R$ ${input.resumo.valorVenda.toFixed(2)}`);
  if (input.resumo?.imposto != null) resumoLines.push(`Impostos: R$ ${input.resumo.imposto.toFixed(2)}`);
  for (const line of resumoLines) {
    doc.text(line, margin, finalY);
    finalY += 4.5;
  }

  finalY += 2;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.setTextColor(180, 83, 9);
  doc.text(`Total: R$ ${input.valorFinal.toFixed(2)}`, margin, finalY);
  finalY += 10;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(30);
  doc.text("Condições comerciais", margin, finalY);
  finalY += 5;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(60);
  const condicoes = [
    input.empresa.prazoEntregaPadrao ? `Prazo de entrega: ${input.empresa.prazoEntregaPadrao}` : "",
    input.empresa.validadePropostaDias
      ? `Validade desta proposta: ${input.empresa.validadePropostaDias} dias`
      : "",
    input.empresa.descontoAVistaPct
      ? `Desconto à vista: ${input.empresa.descontoAVistaPct}%`
      : "",
    listAsText(input.empresa.formasPagamento)
      ? `Formas de pagamento: ${listAsText(input.empresa.formasPagamento)}`
      : "",
    listAsText(input.empresa.condicoesPagamento)
      ? `Condições: ${listAsText(input.empresa.condicoesPagamento)}`
      : "",
  ].filter(Boolean);

  for (const c of condicoes) {
    const wrapped = doc.splitTextToSize(c, pageW - margin * 2);
    doc.text(wrapped, margin, finalY);
    finalY += wrapped.length * 4 + 1;
  }

  if (input.observacoes) {
    finalY += 3;
    doc.setFont("helvetica", "bold");
    doc.text("Observações", margin, finalY);
    finalY += 4;
    doc.setFont("helvetica", "normal");
    const obs = doc.splitTextToSize(input.observacoes, pageW - margin * 2);
    doc.text(obs, margin, finalY);
    finalY += obs.length * 4;
  }

  const footerY = doc.internal.pageSize.getHeight() - 12;
  doc.setDrawColor(200);
  doc.line(margin, footerY - 4, pageW - margin, footerY - 4);
  doc.setFontSize(7.5);
  doc.setTextColor(120);
  doc.text(
    `Documento gerado pelo Gestão Portas — ${input.empresa.nome || "Oficina"} · ${emissao}`,
    margin,
    footerY
  );

  const ab = doc.output("arraybuffer");
  return Buffer.from(ab);
}
