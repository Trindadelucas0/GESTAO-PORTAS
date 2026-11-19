/**
 * Conta as páginas de um PDF gerado pelo react-pdf/pdfkit ou pelo jsPDF.
 * A árvore de páginas fica em texto puro (`/Type /Pages` + `/Count`); os
 * streams de conteúdo é que vêm comprimidos.
 */
export function contarPaginasPdf(pdf: Buffer): number {
  const texto = pdf.toString("latin1");
  let maior = 0;
  const dicionarios = texto.matchAll(/<<[\s\S]*?>>/g);
  for (const encontrado of dicionarios) {
    const trecho = encontrado[0];
    if (trecho.length > 800) continue;
    if (!/\/Type\s*\/Pages\b/.test(trecho)) continue;
    const count = trecho.match(/\/Count\s+(\d+)/);
    if (count) maior = Math.max(maior, Number(count[1]));
  }
  if (maior > 0) return maior;

  const folhas = texto.match(/\/Type\s*\/Page(?!s)\b/g);
  return folhas?.length || 1;
}
