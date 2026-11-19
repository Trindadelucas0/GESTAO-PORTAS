const UNIDADES = [
  "",
  "um",
  "dois",
  "três",
  "quatro",
  "cinco",
  "seis",
  "sete",
  "oito",
  "nove",
  "dez",
  "onze",
  "doze",
  "treze",
  "quatorze",
  "quinze",
  "dezesseis",
  "dezessete",
  "dezoito",
  "dezenove",
];
const DEZENAS = ["", "", "vinte", "trinta", "quarenta", "cinquenta", "sessenta", "setenta", "oitenta", "noventa"];
const CENTENAS = [
  "",
  "cento",
  "duzentos",
  "trezentos",
  "quatrocentos",
  "quinhentos",
  "seiscentos",
  "setecentos",
  "oitocentos",
  "novecentos",
];

function grupo(n: number): string {
  if (n === 0) return "";
  if (n === 100) return "cem";
  const centena = Math.floor(n / 100);
  const resto = n % 100;
  const partes: string[] = [];
  if (centena) partes.push(CENTENAS[centena]);
  if (resto > 0 && resto < 20) partes.push(UNIDADES[resto]);
  else if (resto >= 20) {
    const dezena = Math.floor(resto / 10);
    const unidade = resto % 10;
    partes.push(unidade ? `${DEZENAS[dezena]} e ${UNIDADES[unidade]}` : DEZENAS[dezena]);
  }
  return partes.join(" e ");
}

function inteiro(n: number): string {
  if (n === 0) return "zero";
  const escalas: Array<[number, string, string]> = [
    [1_000_000_000, "bilhão", "bilhões"],
    [1_000_000, "milhão", "milhões"],
    [1000, "mil", "mil"],
  ];
  const pedacos: Array<{ texto: string; valor: number }> = [];
  let restante = n;
  for (const [tamanho, um, muitos] of escalas) {
    const quantidade = Math.floor(restante / tamanho);
    restante %= tamanho;
    if (!quantidade) continue;
    if (tamanho === 1000 && quantidade === 1) pedacos.push({ texto: "mil", valor: 1000 });
    else pedacos.push({ texto: `${grupo(quantidade)} ${quantidade === 1 ? um : muitos}`, valor: quantidade * tamanho });
  }
  if (restante) pedacos.push({ texto: grupo(restante), valor: restante });
  if (pedacos.length === 1) return pedacos[0].texto;
  const ultimo = pedacos.pop() as { texto: string; valor: number };
  const ligaComE = ultimo.valor < 100 || (ultimo.valor % 100 === 0 && ultimo.valor < 1000);
  return `${pedacos.map((pedaco) => pedaco.texto).join(", ")}${ligaComE ? " e " : " "}${ultimo.texto}`;
}

/** Valor em reais por extenso, para o rodapé do quadro de totais do PDF. */
export function valorPorExtenso(valor: number): string {
  const centavosTotais = Math.round((Number(valor) || 0) * 100);
  const sinal = centavosTotais < 0 ? "menos " : "";
  const absoluto = Math.abs(centavosTotais);
  const reais = Math.floor(absoluto / 100);
  const centavos = absoluto % 100;
  const parteReais = reais === 0 ? "" : reais === 1 ? "um real" : `${inteiro(reais)} reais`;
  const parteCentavos =
    centavos === 0 ? "" : centavos === 1 ? "um centavo" : `${inteiro(centavos)} centavos`;
  if (!parteReais && !parteCentavos) return "zero real";
  if (parteReais && parteCentavos) return `${sinal}${parteReais} e ${parteCentavos}`;
  return `${sinal}${parteReais || parteCentavos}`;
}
