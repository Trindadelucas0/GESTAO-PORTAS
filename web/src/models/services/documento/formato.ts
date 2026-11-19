export function moeda(valor: number): string {
  return (Number.isFinite(valor) ? valor : 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

export function dataBr(data: Date): string {
  return data.toLocaleDateString("pt-BR");
}

export function numeroProposta(numero: number | null | undefined): string {
  return numero ? String(numero).padStart(6, "0") : "PRÉVIA";
}

export function documento(valor: string | null | undefined): string {
  const digitos = String(valor || "").replace(/\D/g, "");
  if (digitos.length === 11) {
    return digitos.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4");
  }
  if (digitos.length === 14) {
    return digitos.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, "$1.$2.$3/$4-$5");
  }
  return String(valor || "").trim();
}

export function telefone(valor: string | null | undefined): string {
  const digitos = String(valor || "").replace(/\D/g, "");
  if (digitos.length === 11) return digitos.replace(/(\d{2})(\d{5})(\d{4})/, "($1) $2-$3");
  if (digitos.length === 10) return digitos.replace(/(\d{2})(\d{4})(\d{4})/, "($1) $2-$3");
  return String(valor || "").trim();
}

export function juntarLista(valor: unknown): string {
  if (Array.isArray(valor)) return valor.map((item) => String(item)).filter(Boolean).join("; ");
  if (typeof valor === "string") return valor.trim();
  return "";
}
