"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  detectTipoDocumento,
  isValidCnpj,
  isValidCpf,
  onlyDigits,
} from "@/lib/documento";
import type { CepLookupDto, CnpjLookupDto } from "@/models/services/brasilApi";

export type LookupStatus = "idle" | "loading" | "ok" | "not_found" | "error" | "invalid" | "cpf_only";

export type DocumentoLookupState = {
  status: LookupStatus;
  message: string;
  data: CnpjLookupDto | null;
};

const DEBOUNCE_MS = 500;

export function useDocumentoLookup(
  onFound?: (data: CnpjLookupDto) => void,
  opts?: { mode?: "cpfCnpj" | "cnpj" }
) {
  const mode = opts?.mode || "cpfCnpj";
  const [state, setState] = useState<DocumentoLookupState>({
    status: "idle",
    message: "",
    data: null,
  });
  const lastQueried = useRef("");
  const abortRef = useRef<AbortController | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onFoundRef = useRef(onFound);
  onFoundRef.current = onFound;

  const reset = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    abortRef.current?.abort();
    lastQueried.current = "";
    setState({ status: "idle", message: "", data: null });
  }, []);

  const lookup = useCallback(
    (raw: string) => {
      if (timerRef.current) clearTimeout(timerRef.current);

      const digits = onlyDigits(raw);

      if (mode === "cnpj") {
        if (digits.length < 14) {
          abortRef.current?.abort();
          setState({ status: "idle", message: "", data: null });
          return;
        }
      } else {
        const tipo = detectTipoDocumento(digits);

        if (tipo === "parcial") {
          abortRef.current?.abort();
          setState({ status: "idle", message: "", data: null });
          return;
        }

        if (tipo === "cpf") {
          abortRef.current?.abort();
          if (!isValidCpf(digits)) {
            setState({
              status: "invalid",
              message: "CPF inválido",
              data: null,
            });
            return;
          }
          setState({
            status: "cpf_only",
            message: "Consulta automática disponível só para CNPJ",
            data: null,
          });
          return;
        }
      }

      if (digits.length !== 14) {
        abortRef.current?.abort();
        setState({ status: "idle", message: "", data: null });
        return;
      }

      if (!isValidCnpj(digits)) {
        abortRef.current?.abort();
        setState({ status: "invalid", message: "CNPJ inválido", data: null });
        return;
      }

      if (digits === lastQueried.current) return;

      timerRef.current = setTimeout(async () => {
        abortRef.current?.abort();
        const ac = new AbortController();
        abortRef.current = ac;
        lastQueried.current = digits;
        setState({ status: "loading", message: "Buscando…", data: null });

        try {
          const res = await fetch(`/api/consulta/cnpj?cnpj=${digits}`, {
            signal: ac.signal,
          });
          const body = await res.json().catch(() => ({}));

          if (ac.signal.aborted) return;

          if (res.status === 404) {
            setState({
              status: "not_found",
              message: body.error || "CNPJ não encontrado",
              data: null,
            });
            return;
          }
          if (!res.ok) {
            setState({
              status: "error",
              message: body.error || "Falha ao consultar CNPJ",
              data: null,
            });
            return;
          }

          const data = body as CnpjLookupDto;
          setState({ status: "ok", message: "Dados preenchidos", data });
          onFoundRef.current?.(data);
        } catch (err) {
          if (err instanceof Error && err.name === "AbortError") return;
          setState({
            status: "error",
            message: "Erro de rede ao consultar CNPJ",
            data: null,
          });
        }
      }, DEBOUNCE_MS);
    },
    [mode]
  );

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      abortRef.current?.abort();
    };
  }, []);

  return { ...state, lookup, reset };
}

export type CepLookupState = {
  status: LookupStatus;
  message: string;
  data: CepLookupDto | null;
};

export function useCepLookup(onFound?: (data: CepLookupDto) => void) {
  const [state, setState] = useState<CepLookupState>({
    status: "idle",
    message: "",
    data: null,
  });
  const lastQueried = useRef("");
  const abortRef = useRef<AbortController | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onFoundRef = useRef(onFound);
  onFoundRef.current = onFound;

  const lookup = useCallback((raw: string) => {
    if (timerRef.current) clearTimeout(timerRef.current);

    const digits = onlyDigits(raw);
    if (digits.length !== 8) {
      abortRef.current?.abort();
      setState({ status: "idle", message: "", data: null });
      return;
    }

    if (digits === lastQueried.current) return;

    timerRef.current = setTimeout(async () => {
      abortRef.current?.abort();
      const ac = new AbortController();
      abortRef.current = ac;
      lastQueried.current = digits;
      setState({ status: "loading", message: "Buscando CEP…", data: null });

      try {
        const res = await fetch(`/api/consulta/cep?cep=${digits}`, {
          signal: ac.signal,
        });
        const body = await res.json().catch(() => ({}));

        if (ac.signal.aborted) return;

        if (res.status === 404) {
          setState({
            status: "not_found",
            message: body.error || "CEP não encontrado",
            data: null,
          });
          return;
        }
        if (!res.ok) {
          setState({
            status: "error",
            message: body.error || "Falha ao consultar CEP",
            data: null,
          });
          return;
        }

        const data = body as CepLookupDto;
        setState({ status: "ok", message: "CEP preenchido", data });
        onFoundRef.current?.(data);
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;
        setState({
          status: "error",
          message: "Erro de rede ao consultar CEP",
          data: null,
        });
      }
    }, DEBOUNCE_MS);
  }, []);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      abortRef.current?.abort();
    };
  }, []);

  return { ...state, lookup };
}

/** Preenche vazios; nome/razão sempre na primeira consulta do CNPJ. */
export function applyCnpjToFields(
  data: CnpjLookupDto,
  current: Record<string, string>,
  opts?: { forceNome?: boolean }
): Record<string, string> {
  const forceNome = opts?.forceNome !== false;
  const next = { ...current };
  const setIfEmpty = (key: string, value: string) => {
    if (!value) return;
    if (!String(next[key] || "").trim()) next[key] = value;
  };

  if (forceNome && data.nome) next.nome = data.nome;
  else setIfEmpty("nome", data.nome);

  setIfEmpty("endereco", data.endereco);
  setIfEmpty("bairro", data.bairro);
  setIfEmpty("cidade", data.cidade);
  setIfEmpty("uf", data.uf);
  setIfEmpty("cep", data.cep);
  setIfEmpty("telefone", data.telefone);
  setIfEmpty("email", data.email);
  setIfEmpty("cnae", data.cnae);
  if (data.cnpj) next.cnpj = data.cnpj;
  if (data.cnpj) next.cpfCnpj = data.cnpj;

  return next;
}

export function applyCepToFields(
  data: CepLookupDto,
  current: Record<string, string>
): Record<string, string> {
  const next = { ...current };
  const setIfEmpty = (key: string, value: string) => {
    if (!value) return;
    if (!String(next[key] || "").trim()) next[key] = value;
  };
  setIfEmpty("endereco", data.endereco);
  setIfEmpty("bairro", data.bairro);
  setIfEmpty("cidade", data.cidade);
  setIfEmpty("uf", data.uf);
  if (data.cep) next.cep = data.cep;
  return next;
}
