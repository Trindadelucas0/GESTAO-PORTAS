import * as XLSX from "xlsx";
import type { DreLinhaExportacao } from "@/lib/dre";

export function buildExcelBuffer(rows: Record<string, unknown>[], sheetName = "Dados"): Buffer {
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName);
  const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });
  return Buffer.from(buf);
}

export function buildCsv(rows: Record<string, unknown>[]): string {
  if (rows.length === 0) return "";
  const keys = Object.keys(rows[0]);
  const escape = (v: unknown) => {
    const s = String(v ?? "");
    if (s.includes(",") || s.includes('"') || s.includes("\n")) return `"${s.replaceAll('"', '""')}"`;
    return s;
  };
  return [keys.join(","), ...rows.map((r) => keys.map((k) => escape(r[k])).join(","))].join("\n");
}

export function buildDreExcelBuffer(
  linhasDre: DreLinhaExportacao[],
  movimentos: Record<string, unknown>[],
  periodo: string
): Buffer {
  const dadosDre = [
    ["DRE GERENCIAL — REGIME DE CAIXA"],
    ["Período", periodo],
    [],
    ["Descrição", "Valor (R$)"],
    ...linhasDre.map((linha) => [linha.Descricao, linha.Valor]),
  ];
  const wsDre = XLSX.utils.aoa_to_sheet(dadosDre);
  wsDre["!merges"] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: 1 } }];
  wsDre["!cols"] = [{ wch: 58 }, { wch: 20 }];
  for (let row = 4; row < dadosDre.length; row += 1) {
    const cell = wsDre[XLSX.utils.encode_cell({ r: row, c: 1 })];
    if (cell) cell.z = '#,##0.00;[Red](#,##0.00)';
  }

  const wsMovimentos = XLSX.utils.json_to_sheet(movimentos);
  wsMovimentos["!cols"] = [
    { wch: 12 },
    { wch: 10 },
    { wch: 38 },
    { wch: 30 },
    { wch: 30 },
    { wch: 15 },
    { wch: 18 },
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, wsDre, "DRE");
  XLSX.utils.book_append_sheet(wb, wsMovimentos, "Movimentos");
  const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });
  return Buffer.from(buf);
}
