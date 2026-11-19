"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { Button, Col, Input, Row } from "antd";
import { Field } from "@/components/patterns";
import { CnpjAutoFill, type CnpjAutoFillHandle } from "@/components/DocumentoLookup";
import { maskCpfCnpj } from "@/lib/documento";
import { applyCnpjToFields } from "@/hooks/useDocumentoLookup";
import type { CnpjLookupDto } from "@/models/services/brasilApi";

export type PessoaFormFields = {
  nome: string;
  cpfCnpj: string;
  telefone: string;
  cidade: string;
  email: string;
  cnae: string;
};

const empty: PessoaFormFields = {
  nome: "",
  cpfCnpj: "",
  telefone: "",
  cidade: "",
  email: "",
  cnae: "",
};

/** Formulário compartilhado: fornecedor e transportadora (mesmo padrão de CNPJ). */
export function CadastroPessoaForm({
  action,
  submitLabel = "Salvar",
  defaultValues,
  onSuccess,
}: {
  action: (formData: FormData) => Promise<{ ok: boolean; error?: string } | void>;
  submitLabel?: string;
  className?: string;
  defaultValues?: Partial<PessoaFormFields>;
  onSuccess?: () => void;
}) {
  const [fields, setFields] = useState<PessoaFormFields>({ ...empty, ...defaultValues });
  const [pending, startTransition] = useTransition();
  const cnpjRef = useRef<CnpjAutoFillHandle>(null);

  useEffect(() => {
    setFields({ ...empty, ...defaultValues });
  }, [defaultValues]);

  const set = (key: keyof PessoaFormFields, value: string) =>
    setFields((prev) => ({ ...prev, [key]: value }));

  const onCnpjFound = useCallback((data: CnpjLookupDto) => {
    setFields((prev) => {
      const filled = applyCnpjToFields(data, prev);
      return {
        ...prev,
        nome: filled.nome || prev.nome,
        cpfCnpj: maskCpfCnpj(data.cnpj),
        telefone: filled.telefone || prev.telefone,
        cidade: filled.cidade || prev.cidade,
        email: filled.email || prev.email,
        cnae: filled.cnae || prev.cnae,
      };
    });
  }, []);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData();
    Object.entries(fields).forEach(([k, v]) => fd.set(k, v));
    startTransition(async () => {
      const res = await action(fd);
      if (res && typeof res === "object" && "ok" in res && !res.ok) return;
      onSuccess?.();
    });
  }

  return (
    <form onSubmit={handleSubmit}>
      <Row gutter={16}>
        <Col xs={24} md={12}>
          <Field label="CPF/CNPJ">
            <CnpjAutoFill
              ref={cnpjRef}
              value={fields.cpfCnpj}
              onChange={(masked) => set("cpfCnpj", masked)}
              onFound={onCnpjFound}
            />
          </Field>
        </Col>
        <Col xs={24} md={12}>
          <Field label="Nome / Razão social">
            <Input name="nome" required value={fields.nome} onChange={(e) => set("nome", e.target.value)} />
          </Field>
        </Col>
        <Col xs={24} md={12}>
          <Field label="Telefone">
            <Input name="telefone" value={fields.telefone} onChange={(e) => set("telefone", e.target.value)} />
          </Field>
        </Col>
        <Col xs={24} md={12}>
          <Field label="Cidade">
            <Input name="cidade" value={fields.cidade} onChange={(e) => set("cidade", e.target.value)} />
          </Field>
        </Col>
        <Col xs={24} md={12}>
          <Field label="E-mail">
            <Input name="email" value={fields.email} onChange={(e) => set("email", e.target.value)} />
          </Field>
        </Col>
        <Col xs={24} md={12}>
          <Field label="CNAE">
            <Input
              name="cnae"
              placeholder="Preenchido pelo CNPJ"
              value={fields.cnae}
              onChange={(e) => set("cnae", e.target.value)}
            />
          </Field>
        </Col>
      </Row>

      <Button type="primary" htmlType="submit" loading={pending}>
        {submitLabel}
      </Button>
    </form>
  );
}
