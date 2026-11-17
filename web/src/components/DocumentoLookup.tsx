"use client";

import { useImperativeHandle, forwardRef } from "react";
import { Input, Typography } from "antd";
import { LoadingOutlined } from "@ant-design/icons";
import { maskCep, maskCnpj, maskCpfCnpj } from "@/lib/documento";
import {
  useCepLookup,
  useDocumentoLookup,
  type LookupStatus,
} from "@/hooks/useDocumentoLookup";
import type { CepLookupDto, CnpjLookupDto } from "@/models/services/brasilApi";

const { Text } = Typography;

function statusColor(status: LookupStatus): React.ComponentProps<typeof Text>["type"] {
  if (status === "ok") return "success";
  if (status === "not_found" || status === "error" || status === "invalid") return "danger";
  return "secondary";
}

function StatusMsg({ status, message }: { status: LookupStatus; message: string }) {
  if (!message) return null;
  return (
    <Text type={statusColor(status)} style={{ fontSize: 12, display: "block", marginTop: 4 }}>
      {message}
    </Text>
  );
}

/** Input visual com máscara (sem lookup). Preferir CnpjAutoFill nos formulários. */
export function DocumentoInput({
  name,
  value,
  onChange,
  status = "idle",
  message = "",
  placeholder = "00.000.000/0000-00",
  id,
  mode = "cpfCnpj",
}: {
  name?: string;
  value: string;
  onChange: (masked: string) => void;
  status?: LookupStatus;
  message?: string;
  placeholder?: string;
  className?: string;
  id?: string;
  mode?: "cpfCnpj" | "cnpj";
}) {
  const mask = mode === "cnpj" ? maskCnpj : maskCpfCnpj;
  return (
    <div>
      <Input
        id={id}
        name={name}
        value={value}
        inputMode="numeric"
        autoComplete="off"
        placeholder={placeholder}
        status={status === "not_found" || status === "invalid" || status === "error" ? "error" : undefined}
        suffix={status === "loading" ? <LoadingOutlined /> : <span />}
        onChange={(e) => onChange(mask(e.target.value))}
      />
      <StatusMsg status={status} message={message} />
    </div>
  );
}

export function CepInput({
  name,
  value,
  onChange,
  status = "idle",
  message = "",
  placeholder = "00000-000",
}: {
  name?: string;
  value: string;
  onChange: (masked: string) => void;
  status?: LookupStatus;
  message?: string;
  placeholder?: string;
  className?: string;
}) {
  return (
    <div>
      <Input
        name={name}
        value={value}
        inputMode="numeric"
        autoComplete="postal-code"
        placeholder={placeholder}
        status={status === "not_found" || status === "invalid" || status === "error" ? "error" : undefined}
        suffix={status === "loading" ? <LoadingOutlined /> : <span />}
        onChange={(e) => onChange(maskCep(e.target.value))}
      />
      <StatusMsg status={status} message={message} />
    </div>
  );
}

export type CnpjAutoFillHandle = { reset: () => void };

/**
 * Campo CPF/CNPJ com consulta Brasil API embutida.
 * Use em qualquer formulário: ao completar 14 dígitos, chama onFound.
 */
export const CnpjAutoFill = forwardRef<
  CnpjAutoFillHandle,
  {
    value: string;
    onChange: (masked: string) => void;
    onFound: (data: CnpjLookupDto) => void;
    name?: string;
    className?: string;
    placeholder?: string;
    /** Só CNPJ (ex.: empresa). Default: CPF ou CNPJ. */
    mode?: "cpfCnpj" | "cnpj";
  }
>(function CnpjAutoFill({ value, onChange, onFound, name, placeholder, mode = "cpfCnpj" }, ref) {
  const lookup = useDocumentoLookup(onFound, { mode });
  useImperativeHandle(ref, () => ({ reset: lookup.reset }), [lookup.reset]);

  return (
    <DocumentoInput
      name={name}
      value={value}
      placeholder={placeholder}
      mode={mode}
      status={lookup.status}
      message={lookup.message}
      onChange={(masked) => {
        onChange(masked);
        lookup.lookup(masked);
      }}
    />
  );
});

export type CepAutoFillHandle = { reset: () => void };

/** Campo CEP com consulta Brasil API embutida. */
export const CepAutoFill = forwardRef<
  CepAutoFillHandle,
  {
    value: string;
    onChange: (masked: string) => void;
    onFound: (data: CepLookupDto) => void;
    name?: string;
    className?: string;
    placeholder?: string;
  }
>(function CepAutoFill({ value, onChange, onFound, name, placeholder }, ref) {
  const lookup = useCepLookup(onFound);
  useImperativeHandle(ref, () => ({ reset: () => {} }), []);

  return (
    <CepInput
      name={name}
      value={value}
      placeholder={placeholder}
      status={lookup.status}
      message={lookup.message}
      onChange={(masked) => {
        onChange(masked);
        lookup.lookup(masked);
      }}
    />
  );
});
