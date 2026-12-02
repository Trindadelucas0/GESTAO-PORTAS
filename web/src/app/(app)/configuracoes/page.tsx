"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, Card, Flex, Input, InputNumber, Spin, Tabs, Typography, Upload } from "antd";
import { UploadOutlined } from "@ant-design/icons";
import { ModuleFrame, QuickLinks } from "@/components/ModuleFrame";
import { Field } from "@/components/patterns";
import { CnpjAutoFill } from "@/components/DocumentoLookup";
import { useFeedback } from "@/lib/feedback";
import { maskCnpj, onlyDigits } from "@/lib/documento";
import { applyCnpjToFields } from "@/hooks/useDocumentoLookup";
import type { CnpjLookupDto } from "@/models/services/brasilApi";

const { Text } = Typography;

type Tab = "empresa" | "margens" | "custos" | "imposto_venda" | "imposto_servico" | "prazos";

type Config = Record<string, unknown>;

export default function ConfiguracoesPage() {
  const feedback = useFeedback();
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("empresa");
  const [cfg, setCfg] = useState<Config | null>(null);
  const [cnpjDisplay, setCnpjDisplay] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);

  useEffect(() => {
    fetch("/api/ajustes")
      .then((r) => r.json())
      .then((data: Config) => {
        setCfg(data);
        setCnpjDisplay(maskCnpj(String(data.cnpj || "")));
      });
  }, []);

  const onCnpjFound = useCallback(
    (data: CnpjLookupDto) => {
      setCfg((prev) => {
        if (!prev) return prev;
        const current = {
          nome: String(prev.nome || ""),
          endereco: String(prev.endereco || ""),
          email: String(prev.email || ""),
          telefone: String(prev.telefone || ""),
          cidadeEstado: String(prev.cidadeEstado || ""),
          cnae: String(prev.cnae || ""),
          cnpj: String(prev.cnpj || ""),
        };
        const filled = applyCnpjToFields(data, {
          nome: current.nome,
          endereco: current.endereco,
          email: current.email,
          telefone: current.telefone,
          cnae: current.cnae,
          cnpj: current.cnpj,
          cidade: "",
          uf: "",
        });
        const cidadeEstado =
          current.cidadeEstado.trim() || [filled.cidade, filled.uf].filter(Boolean).join("/") || "";
        return {
          ...prev,
          nome: filled.nome,
          endereco: filled.endereco || current.endereco,
          email: filled.email || current.email,
          telefone: filled.telefone || current.telefone,
          cnae: filled.cnae || current.cnae,
          cnpj: maskCnpj(data.cnpj),
          cidadeEstado,
        };
      });
      setCnpjDisplay(maskCnpj(data.cnpj));
      feedback.success("Dados preenchidos via Brasil API");
    },
    [feedback]
  );

  async function salvar() {
    if (!cfg) return;
    const digits = onlyDigits(cnpjDisplay);
    if (digits.length > 0 && digits.length < 14) {
      feedback.error("CNPJ incompleto — informe 14 dígitos ou limpe o campo");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/ajustes", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...cfg, cnpj: cnpjDisplay }),
      });
      if (res.ok) {
        feedback.success("Configurações salvas");
        router.refresh();
      } else feedback.error("Falha ao salvar configurações");
    } finally {
      setSaving(false);
    }
  }

  if (!cfg) {
    return (
      <Flex vertical align="center" gap={12} style={{ padding: 64 }}>
        <Spin />
        <Text type="secondary">Carregando configurações…</Text>
      </Flex>
    );
  }

  const set = (k: string, v: unknown) => setCfg({ ...cfg, [k]: v });
  const num = (k: string) => Number(cfg[k] ?? 0);

  const empresa = (
    <>
      <Field label="CNPJ">
        <CnpjAutoFill
          mode="cnpj"
          value={cnpjDisplay}
          placeholder="00.000.000/0000-00"
          onChange={(masked) => {
            setCnpjDisplay(masked);
            set("cnpj", masked);
          }}
          onFound={onCnpjFound}
        />
      </Field>
      <Field label="Nome da empresa">
        <Input value={String(cfg.nome || "")} onChange={(e) => set("nome", e.target.value)} />
      </Field>
      <Field label="CNAE">
        <Input
          value={String(cfg.cnae || "")}
          onChange={(e) => set("cnae", e.target.value)}
          placeholder="Preenchido automaticamente pelo CNPJ"
        />
      </Field>
      <Field label="Endereço">
        <Input value={String(cfg.endereco || "")} onChange={(e) => set("endereco", e.target.value)} />
      </Field>
      <Field label="E-mail">
        <Input value={String(cfg.email || "")} onChange={(e) => set("email", e.target.value)} />
      </Field>
      <Field label="Telefone">
        <Input value={String(cfg.telefone || "")} onChange={(e) => set("telefone", e.target.value)} />
      </Field>
      <Field label="WhatsApp">
        <Input value={String(cfg.whatsapp || "")} onChange={(e) => set("whatsapp", e.target.value)} />
      </Field>
      <Field label="Cidade / UF">
        <Input
          value={String(cfg.cidadeEstado || "")}
          onChange={(e) => set("cidadeEstado", e.target.value)}
        />
      </Field>
      <Field label="Logo da empresa">
        <Upload
          accept="image/*"
          showUploadList={false}
          beforeUpload={async (file) => {
            setUploadingLogo(true);
            try {
              const fd = new FormData();
              fd.set("file", file as File);
              fd.set("empresa", "1");
              const res = await fetch("/api/upload", { method: "POST", body: fd });
              const data = await res.json().catch(() => ({}));
              if (res.ok) {
                setCfg((current) => (current ? { ...current, logoUrl: data.url } : current));
                feedback.success("Logo salva e aplicada no sistema");
                router.refresh();
              } else {
                feedback.error(data.error || "Falha no upload da logo");
              }
            } catch {
              feedback.error("Não foi possível enviar a logo. Tente novamente.");
            } finally {
              setUploadingLogo(false);
            }
            return false;
          }}
        >
          <Button icon={<UploadOutlined />} loading={uploadingLogo}>
            {cfg.logoUrl ? "Trocar logo" : "Enviar logo"}
          </Button>
        </Upload>
        {cfg.logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={String(cfg.logoUrl)}
            alt="Logo empresa"
            style={{ height: 56, marginTop: 12, objectFit: "contain", display: "block" }}
          />
        ) : null}
        <Text type="secondary" style={{ display: "block", marginTop: 8, fontSize: 12 }}>
          Esta logo é salva no envio e usada no sistema, nos orçamentos e nos documentos.
        </Text>
      </Field>
      <Text type="secondary" style={{ fontSize: 12 }}>
        Digite o CNPJ completo para buscar razão social, CNAE e endereço na Brasil API.
        {onlyDigits(cnpjDisplay).length > 0 && onlyDigits(cnpjDisplay).length < 14
          ? " (aguardando 14 dígitos)"
          : ""}
      </Text>
    </>
  );

  const percentField = (label: string, key: string, hint?: string) => (
    <>
      <Field label={label}>
        <InputNumber
          value={num(key)}
          onChange={(v) => set(key, Number(v ?? 0))}
          min={0}
          step={0.5}
          decimalSeparator=","
          addonAfter="%"
          style={{ width: "100%" }}
        />
      </Field>
      {hint ? <Text type="secondary">{hint}</Text> : null}
    </>
  );

  const content: Record<Tab, React.ReactNode> = {
    empresa,
    margens: (
      <>
        {percentField("Margem cliente final", "margemClientePct")}
        {percentField(
          "Margem parceiro / revendedor",
          "margemParceiroPct",
          "Margens só se alteram aqui — ficam ocultas na proposta."
        )}
      </>
    ),
    custos: percentField(
      "Comissão vendedor padrão",
      "comissaoVendedorPct",
      "Custo fixo e frete padrão ficam em Configurações de cálculo. A instalação é informada nas Medidas da proposta."
    ),
    imposto_venda: percentField("Imposto de venda", "impostoVendaPct"),
    imposto_servico: percentField(
      "Imposto de serviço",
      "impostoServicoPct",
      "Usado só em propostas de serviço."
    ),
    prazos: (
      <>
        <Field label="Prazo de entrega padrão">
          <Input
            value={String(cfg.prazoEntregaPadrao || "")}
            onChange={(e) => set("prazoEntregaPadrao", e.target.value)}
          />
        </Field>
        <Field label="Validade da proposta (dias)">
          <InputNumber
            value={num("validadePropostaDias")}
            onChange={(v) => set("validadePropostaDias", Number(v ?? 0))}
            min={0}
            style={{ width: "100%" }}
          />
        </Field>
        {percentField("Desconto à vista", "descontoAVistaPct")}
      </>
    ),
  };

  return (
    <ModuleFrame
      title="Configurações gerais"
      subtitle="Calibre a oficina antes de orçar — dados dos seeds de domínio."
      actions={
        <Link href="/configuracoes/calculo">
          <Button>Ir para cálculo</Button>
        </Link>
      }
    >
      <QuickLinks
        links={[
          { href: "/configuracoes/materiais", label: "Materiais" },
          { href: "/configuracoes/calculo", label: "Regras de cálculo" },
          { href: "/usuarios", label: "Usuários" },
        ]}
      />

      <Card>
        <Tabs
          activeKey={tab}
          onChange={(k) => setTab(k as Tab)}
          items={[
            { key: "empresa", label: "Empresa" },
            { key: "margens", label: "Margens" },
            { key: "custos", label: "Custos" },
            { key: "imposto_venda", label: "Imposto de venda" },
            { key: "imposto_servico", label: "Imposto de serviço" },
            { key: "prazos", label: "Prazos" },
          ].map((t) => ({
            key: t.key,
            label: t.label,
            children: <div style={{ maxWidth: 520 }}>{content[t.key as Tab]}</div>,
          }))}
        />

        <Button type="primary" loading={saving} onClick={() => void salvar()}>
          Salvar configurações
        </Button>
      </Card>
    </ModuleFrame>
  );
}
