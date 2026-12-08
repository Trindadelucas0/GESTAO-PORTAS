"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState, Suspense } from "react";
import Link from "next/link";
import {
  Alert,
  Button,
  Card,
  Col,
  Descriptions,
  Empty,
  Flex,
  Input,
  Row,
  Segmented,
  Select,
  Space,
  Spin,
  Typography,
  Upload,
} from "antd";
import { InboxOutlined, SearchOutlined } from "@ant-design/icons";
import { WizardShell, WizardActions } from "@/components/propostas/WizardShell";
import { Field, FormSection } from "@/components/patterns";
import { useFeedback } from "@/lib/feedback";
import wizard from "@/data/seeds/wizard-porta-seed.json";

const { Text } = Typography;

type ClienteOpt = { id: string; nome: string; telefone: string; cidade: string; logoUrl?: string };

const TIPOS = [
  {
    id: "peca_completa",
    label: "Peça completa (porta)",
    desc: "BOM, motor, eixo e valor final completo.",
  },
  { id: "revendedor", label: "Revendedor", desc: "Mesma peça com margem de parceiro." },
  { id: "materiais", label: "Só materiais", desc: "Tabela de itens sem fabricação de porta." },
  { id: "servicos", label: "Só serviços", desc: "Mão de obra e serviços avulsos." },
] as const;

function NovaPropostaInner() {
  const router = useRouter();
  const feedback = useFeedback();
  const search = useSearchParams();
  const tipoQuery = search.get("tipo");
  const [tipo, setTipo] = useState<string>(
    tipoQuery === "revendedor"
      ? "revendedor"
      : tipoQuery === "materiais"
        ? "materiais"
        : tipoQuery === "servicos"
          ? "servicos"
          : "peca_completa"
  );
  const [clientes, setClientes] = useState<ClienteOpt[]>([]);
  const [modoCliente, setModoCliente] = useState<"cadastrado" | "novo">("cadastrado");
  const [clienteId, setClienteId] = useState("");
  const [busca, setBusca] = useState("");
  const [nome, setNome] = useState("");
  const [telefone, setTelefone] = useState("");
  const [cidade, setCidade] = useState("");
  const [logoUrl, setLogoUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/clientes")
      .then((r) => r.json())
      .then((d) => setClientes(Array.isArray(d) ? d : d.clientes || []))
      .catch(() => setClientes([]));
  }, []);

  const filtrados = useMemo(() => {
    const q = busca.trim().toLowerCase();
    if (!q) return clientes;
    return clientes.filter(
      (c) =>
        c.nome.toLowerCase().includes(q) ||
        (c.telefone || "").includes(q) ||
        (c.cidade || "").toLowerCase().includes(q)
    );
  }, [clientes, busca]);

  function onPickCliente(id: string) {
    setClienteId(id);
    const c = clientes.find((x) => x.id === id);
    if (c) {
      setNome(c.nome);
      setTelefone(c.telefone || "");
      setCidade(c.cidade || "");
      setLogoUrl(c.logoUrl || "");
      setModoCliente("cadastrado");
    }
  }

  function switchNovo() {
    setModoCliente("novo");
    setClienteId("");
    setNome("");
    setTelefone("");
    setCidade("");
    setLogoUrl("");
  }

  async function onUpload(file: File) {
    if (!clienteId) {
      feedback.error("Selecione um cliente cadastrado antes do logo.");
      return false;
    }
    const fd = new FormData();
    fd.set("file", file);
    fd.set("clienteId", clienteId);
    const res = await fetch("/api/upload", { method: "POST", body: fd });
    const data = await res.json();
    if (!res.ok) {
      feedback.error(data.error || "Falha no upload");
      return false;
    }
    setLogoUrl(data.url);
    feedback.success("Logo enviado");
    return false;
  }

  async function continuar() {
    if (modoCliente === "cadastrado" && !clienteId) {
      setError("Selecione um cliente cadastrado ou escolha Novo cliente.");
      return;
    }
    if (!nome.trim()) {
      setError("Informe o nome do cliente.");
      return;
    }
    setLoading(true);
    setError("");
    const res = await fetch("/api/propostas", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        tipo,
        clienteId: clienteId || undefined,
        clienteNome: nome.trim(),
        telefone,
        cidade,
        dados: {
          medidas: { ...wizard.porta.casoPrint },
          acabamento: {
            acabamento: "Galvanizada natural",
            travaLaminas: true,
            soleira: true,
            fitaPvc: true,
            corFita: "Preto",
            borrachaSoleira: true,
            central220v: true,
          },
          parceiro: tipo === "revendedor",
          logoCliente: logoUrl,
          itens: tipo === "materiais" || tipo === "servicos" ? [] : undefined,
        },
      }),
    });
    setLoading(false);
    if (!res.ok) {
      setError("Não foi possível criar a proposta");
      feedback.error("Falha ao criar proposta");
      return;
    }
    const data = await res.json();
    feedback.success("Proposta criada");
    if (tipo === "materiais" || tipo === "servicos") {
      router.push(`/propostas/${data.id}/apuracao`);
      return;
    }
    router.push(`/propostas/${data.id}/medidas`);
  }

  const selected = clientes.find((c) => c.id === clienteId);

  return (
    <WizardShell
      propostaId="nova"
      current="tipo"
      title="Nova proposta"
      subtitle="Escolha o tipo e vincule o cliente cadastrado."
    >
      <FormSection title="Tipo de orçamento">
        <Row gutter={[12, 12]}>
          {TIPOS.map((opt) => {
            const active = tipo === opt.id;
            return (
              <Col key={opt.id} xs={24} sm={12}>
                <Card
                  hoverable
                  onClick={() => setTipo(opt.id)}
                  styles={{ body: { padding: 16 } }}
                  style={{
                    height: "100%",
                    cursor: "pointer",
                    borderColor: active ? "var(--brand-red)" : undefined,
                    background: active ? "var(--brand-red-soft)" : undefined,
                  }}
                >
                  <Text strong style={{ display: "block" }}>
                    {opt.label}
                  </Text>
                  <Text type="secondary" style={{ fontSize: 12 }}>
                    {opt.desc}
                  </Text>
                </Card>
              </Col>
            );
          })}
        </Row>
      </FormSection>

      <FormSection title="Cliente">
        <Flex wrap gap={8} style={{ marginBottom: 16 }}>
          <Segmented
            value={modoCliente}
            onChange={(v) => (v === "novo" ? switchNovo() : setModoCliente("cadastrado"))}
            options={[
              { value: "cadastrado", label: "Cliente cadastrado" },
              { value: "novo", label: "Novo cliente" },
            ]}
          />
          <Link href="/cadastros/clientes">
            <Button type="link">Gerenciar cadastro</Button>
          </Link>
        </Flex>

        {modoCliente === "cadastrado" ? (
          <>
            {clientes.length === 0 ? (
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description="Nenhum cliente cadastrado."
                style={{ marginBottom: 16 }}
              >
                <Link href="/cadastros/clientes">
                  <Button type="primary">Cadastrar cliente</Button>
                </Link>
              </Empty>
            ) : (
              <>
                <Field label="Buscar">
                  <Input
                    value={busca}
                    onChange={(e) => setBusca(e.target.value)}
                    placeholder="Nome, telefone ou cidade…"
                    prefix={<SearchOutlined />}
                    allowClear
                  />
                </Field>
                <Field
                  label="Cliente cadastrado"
                  error={error && !clienteId ? error : undefined}
                >
                  <Select
                    value={clienteId || undefined}
                    onChange={onPickCliente}
                    showSearch
                    optionFilterProp="label"
                    placeholder="Selecione…"
                    style={{ width: "100%" }}
                    status={error && !clienteId ? "error" : undefined}
                    options={filtrados.map((c) => ({
                      value: c.id,
                      label: `${c.nome}${c.cidade ? ` · ${c.cidade}` : ""}${c.telefone ? ` · ${c.telefone}` : ""}`,
                    }))}
                  />
                </Field>
              </>
            )}

            {selected ? (
              <Descriptions
                size="small"
                bordered
                column={{ xs: 1, md: 3 }}
                style={{ marginTop: 12 }}
                items={[
                  { key: "nome", label: "Nome", children: selected.nome },
                  { key: "tel", label: "Telefone", children: selected.telefone || "—" },
                  { key: "cidade", label: "Cidade", children: selected.cidade || "—" },
                ]}
              />
            ) : null}
          </>
        ) : (
          <>
            <Field label="Nome / Razão social" error={!nome.trim() && error ? error : undefined}>
              <Input
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder="Ex.: Portões Silva Ltda"
                status={!nome.trim() && error ? "error" : undefined}
              />
            </Field>
            <Row gutter={16}>
              <Col xs={24} md={12}>
                <Field label="Telefone / WhatsApp">
                  <Input
                    value={telefone}
                    onChange={(e) => setTelefone(e.target.value)}
                    placeholder="(11) 99999-0000"
                  />
                </Field>
              </Col>
              <Col xs={24} md={12}>
                <Field label="Cidade">
                  <Input
                    value={cidade}
                    onChange={(e) => setCidade(e.target.value)}
                    placeholder="São Paulo"
                  />
                </Field>
              </Col>
            </Row>
          </>
        )}

        <Field label="Logo do cliente (opcional)">
          <Upload.Dragger
            accept="image/*"
            disabled={!clienteId}
            showUploadList={false}
            beforeUpload={(file) => onUpload(file as File)}
          >
            <p className="ant-upload-drag-icon">
              <InboxOutlined />
            </p>
            <p className="ant-upload-text">
              {clienteId
                ? "Clique ou arraste o logo para enviar"
                : "Selecione um cliente cadastrado para enviar logo"}
            </p>
            <p className="ant-upload-hint">PNG, JPG — opcional</p>
          </Upload.Dragger>
          {logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logoUrl} alt="Logo cliente" style={{ height: 56, marginTop: 12, objectFit: "contain" }} />
          ) : null}
        </Field>
      </FormSection>

      <Text type="secondary">Na Apuração, use o Resumo comercial para aplicar desconto e conferir o lucro estimado.</Text>
      {error ? <Alert type="error" message={error} showIcon /> : null}

      <WizardActions>
        <Button onClick={() => router.push("/propostas")}>Cancelar</Button>
        <Space style={{ marginInlineStart: "auto" }}>
          <Button type="primary" loading={loading} onClick={() => void continuar()}>
            Continuar
          </Button>
        </Space>
      </WizardActions>
    </WizardShell>
  );
}

export default function NovaPropostaPage() {
  return (
    <Suspense fallback={<Spin style={{ display: "block", margin: "64px auto" }} />}>
      <NovaPropostaInner />
    </Suspense>
  );
}
