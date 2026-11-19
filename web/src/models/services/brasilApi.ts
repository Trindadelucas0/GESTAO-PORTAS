import { onlyDigits } from "@/lib/documento";

const BASE = "https://brasilapi.com.br/api";

const DEFAULT_HEADERS = {
  Accept: "application/json",
  "User-Agent": "GestaoPortas/1.0 (ERP)",
};

export type CnpjLookupDto = {
  cnpj: string;
  nome: string;
  nomeFantasia: string;
  endereco: string;
  bairro: string;
  cidade: string;
  uf: string;
  cep: string;
  telefone: string;
  email: string;
  cnae: string;
  cnaeDescricao: string;
};

export type CepLookupDto = {
  cep: string;
  endereco: string;
  bairro: string;
  cidade: string;
  uf: string;
};

export class BrasilApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "BrasilApiError";
    this.status = status;
  }
}

type BrasilCnpjResponse = {
  cnpj?: string;
  razao_social?: string;
  nome_fantasia?: string;
  logradouro?: string;
  numero?: string;
  complemento?: string;
  bairro?: string;
  municipio?: string;
  uf?: string;
  cep?: string;
  /** Na Brasil API costuma vir DDD+número juntos, ex.: "1123851939". */
  ddd_telefone_1?: string;
  ddd_telefone_2?: string;
  email?: string | null;
  cnae_fiscal?: number | string;
  cnae_fiscal_descricao?: string;
};

type BrasilCepResponse = {
  cep?: string;
  street?: string;
  neighborhood?: string;
  city?: string;
  state?: string;
};

function formatCnae(code: number | string | undefined, descricao?: string): string {
  if (code === undefined || code === null || code === "") return "";
  const digits = onlyDigits(String(code));
  const padded = digits.padStart(7, "0");
  const formatted =
    padded.length >= 7
      ? `${padded.slice(0, 4)}-${padded.slice(4, 5)}/${padded.slice(5)}`
      : digits;
  if (descricao) return `${formatted} — ${descricao}`;
  return formatted;
}

function buildEndereco(logradouro?: string, numero?: string, complemento?: string): string {
  const parts = [logradouro, numero, complemento].map((p) => (p || "").trim()).filter(Boolean);
  return parts.join(", ");
}

function buildTelefone(raw?: string): string {
  const digits = onlyDigits(String(raw || ""));
  if (!digits) return "";
  // DDD (2) + número (8 ou 9)
  if (digits.length >= 10) {
    const ddd = digits.slice(0, 2);
    const num = digits.slice(2);
    if (num.length === 9) return `(${ddd}) ${num.slice(0, 5)}-${num.slice(5)}`;
    if (num.length === 8) return `(${ddd}) ${num.slice(0, 4)}-${num.slice(4)}`;
    return `(${ddd}) ${num}`;
  }
  return digits;
}

export async function fetchCnpj(cnpjRaw: string, signal?: AbortSignal): Promise<CnpjLookupDto> {
  const cnpj = onlyDigits(cnpjRaw);
  if (cnpj.length !== 14) {
    throw new BrasilApiError("CNPJ deve ter 14 dígitos", 400);
  }

  const res = await fetch(`${BASE}/cnpj/v1/${cnpj}`, {
    signal,
    headers: DEFAULT_HEADERS,
    cache: "no-store",
  });

  if (res.status === 404) {
    throw new BrasilApiError("CNPJ não encontrado", 404);
  }
  if (res.status === 429) {
    throw new BrasilApiError("Limite de consultas atingido. Tente novamente em instantes.", 429);
  }
  if (!res.ok) {
    throw new BrasilApiError("Falha ao consultar CNPJ", res.status >= 500 ? 502 : res.status);
  }

  const data = (await res.json()) as BrasilCnpjResponse;
  const nome = (data.razao_social || data.nome_fantasia || "").trim();
  const cnaeDescricao = (data.cnae_fiscal_descricao || "").trim();

  return {
    cnpj,
    nome,
    nomeFantasia: (data.nome_fantasia || "").trim(),
    endereco: buildEndereco(data.logradouro, data.numero, data.complemento),
    bairro: (data.bairro || "").trim(),
    cidade: (data.municipio || "").trim(),
    uf: (data.uf || "").trim().toUpperCase(),
    cep: onlyDigits(data.cep || ""),
    telefone: buildTelefone(data.ddd_telefone_1 || data.ddd_telefone_2),
    email: (data.email || "").trim(),
    cnae: formatCnae(data.cnae_fiscal, cnaeDescricao),
    cnaeDescricao,
  };
}

export async function fetchCep(cepRaw: string, signal?: AbortSignal): Promise<CepLookupDto> {
  const cep = onlyDigits(cepRaw);
  if (cep.length !== 8) {
    throw new BrasilApiError("CEP deve ter 8 dígitos", 400);
  }

  const res = await fetch(`${BASE}/cep/v1/${cep}`, {
    signal,
    headers: DEFAULT_HEADERS,
    cache: "no-store",
  });

  if (res.status === 404) {
    throw new BrasilApiError("CEP não encontrado", 404);
  }
  if (res.status === 429) {
    throw new BrasilApiError("Limite de consultas atingido. Tente novamente em instantes.", 429);
  }
  if (!res.ok) {
    throw new BrasilApiError("Falha ao consultar CEP", res.status >= 500 ? 502 : res.status);
  }

  const data = (await res.json()) as BrasilCepResponse;
  return {
    cep,
    endereco: (data.street || "").trim(),
    bairro: (data.neighborhood || "").trim(),
    cidade: (data.city || "").trim(),
    uf: (data.state || "").trim().toUpperCase(),
  };
}
