"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { Button, Col, Input, Row } from "antd";
import { Field } from "@/components/patterns";
import {
  CepAutoFill,
  CnpjAutoFill,
  type CnpjAutoFillHandle,
} from "@/components/DocumentoLookup";
import { maskCep, maskCpfCnpj } from "@/lib/documento";
import { applyCepToFields, applyCnpjToFields } from "@/hooks/useDocumentoLookup";
import type { CepLookupDto, CnpjLookupDto } from "@/models/services/brasilApi";

export type ClienteFormFields = {
  nome: string;
  cpfCnpj: string;
  telefone: string;
  email: string;
  endereco: string;
  bairro: string;
  cidade: string;
  uf: string;
  cep: string;
  cnae: string;
  obs: string;
};

const empty: ClienteFormFields = {
  nome: "",
  cpfCnpj: "",
  telefone: "",
  email: "",
  endereco: "",
  bairro: "",
  cidade: "",
  uf: "",
  cep: "",
  cnae: "",
  obs: "",
};

export function ClienteForm({
  action,
  defaultValues,
  submitLabel = "Salvar cliente",
  onSuccess,
}: {
  action: (formData: FormData) => Promise<{ ok: boolean; error?: string } | void>;
  defaultValues?: Partial<ClienteFormFields>;
  submitLabel?: string;
  onSuccess?: () => void;
}) {
  const [fields, setFields] = useState<ClienteFormFields>({ ...empty, ...defaultValues });
  const [pending, startTransition] = useTransition();
  const cnpjRef = useRef<CnpjAutoFillHandle>(null);

  useEffect(() => {
    setFields({ ...empty, ...defaultValues });
  }, [defaultValues]);

  const set = (key: keyof ClienteFormFields, value: string) =>
    setFields((prev) => ({ ...prev, [key]: value }));

  const onCnpjFound = useCallback((data: CnpjLookupDto) => {
    setFields((prev) => {
      const filled = applyCnpjToFields(data, prev);
      return {
        ...prev,
        ...filled,
        cpfCnpj: maskCpfCnpj(data.cnpj),
        cep: data.cep ? maskCep(data.cep) : prev.cep,
      } as ClienteFormFields;
    });
  }, []);

  const onCepFound = useCallback((data: CepLookupDto) => {
    setFields((prev) => {
      const filled = applyCepToFields(data, prev);
      return { ...prev, ...filled, cep: maskCep(data.cep) } as ClienteFormFields;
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
            <Input
              name="nome"
              required
              placeholder="Razão social ou nome fantasia"
              value={fields.nome}
              onChange={(e) => set("nome", e.target.value)}
            />
          </Field>
        </Col>
        <Col xs={24} md={12}>
          <Field label="Telefone / WhatsApp">
            <Input
              name="telefone"
              placeholder="(11) 99999-0000"
              value={fields.telefone}
              onChange={(e) => set("telefone", e.target.value)}
            />
          </Field>
        </Col>
        <Col xs={24} md={12}>
          <Field label="E-mail">
            <Input
              name="email"
              type="email"
              placeholder="contato@empresa.com"
              value={fields.email}
              onChange={(e) => set("email", e.target.value)}
            />
          </Field>
        </Col>
        <Col xs={24} md={12}>
          <Field label="CEP">
            <CepAutoFill
              value={fields.cep}
              onChange={(masked) => set("cep", masked)}
              onFound={onCepFound}
            />
          </Field>
        </Col>
        <Col xs={24} md={12}>
          <Field label="Endereço">
            <Input
              name="endereco"
              value={fields.endereco}
              onChange={(e) => set("endereco", e.target.value)}
            />
          </Field>
        </Col>
        <Col xs={24} md={12}>
          <Field label="Bairro">
            <Input name="bairro" value={fields.bairro} onChange={(e) => set("bairro", e.target.value)} />
          </Field>
        </Col>
        <Col xs={24} md={12}>
          <Field label="Cidade">
            <Input name="cidade" value={fields.cidade} onChange={(e) => set("cidade", e.target.value)} />
          </Field>
        </Col>
        <Col xs={12} md={6}>
          <Field label="UF">
            <Input
              name="uf"
              maxLength={2}
              placeholder="SP"
              value={fields.uf}
              onChange={(e) => set("uf", e.target.value.toUpperCase())}
            />
          </Field>
        </Col>
        <Col xs={12} md={6}>
          <Field label="CNAE">
            <Input
              name="cnae"
              placeholder="Preenchido pelo CNPJ"
              value={fields.cnae}
              onChange={(e) => set("cnae", e.target.value)}
            />
          </Field>
        </Col>
        <Col xs={24} md={12}>
          <Field label="Observações">
            <Input name="obs" value={fields.obs} onChange={(e) => set("obs", e.target.value)} />
          </Field>
        </Col>
      </Row>

      <Button type="primary" htmlType="submit" loading={pending}>
        {submitLabel}
      </Button>
    </form>
  );
}
