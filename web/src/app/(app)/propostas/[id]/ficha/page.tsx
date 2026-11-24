"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Alert, Button, Card, Checkbox, Col, Flex, Row, Space, Spin, Typography } from "antd";
import { PrinterOutlined, ShareAltOutlined, WhatsAppOutlined } from "@ant-design/icons";
import { WizardShell, WizardActions } from "@/components/propostas/WizardShell";
import { FormCard, PageSplit, StatusPill } from "@/components/ModuleFrame";
import { CompanyMark } from "@/components/Brand";
import { DEFAULT_COMPANY_LOGO_SRC, DEFAULT_COMPANY_NAME } from "@/lib/branding";
import { money } from "@/lib/utils";

const { Text, Title } = Typography;

export default function FichaPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [p, setP] = useState<{
    numero: number;
    clienteNome: string;
    valorFinal: number;
    status: string;
    shareToken?: string | null;
    validoAte?: string | null;
    calcSnapshot?: { bom?: Array<{ desc: string; quantidade: number; unidade: string }> };
  } | null>(null);
  const [gerarOf, setGerarOf] = useState(true);
  const [msg, setMsg] = useState("");
  const [shareUrl, setShareUrl] = useState("");
  const [sharing, setSharing] = useState(false);
  const [company, setCompany] = useState({
    name: DEFAULT_COMPANY_NAME,
    logoUrl: DEFAULT_COMPANY_LOGO_SRC,
  });

  useEffect(() => {
    void Promise.all([
      fetch(`/api/propostas/${id}`).then((r) => r.json()),
      fetch("/api/ajustes").then((r) => (r.ok ? r.json() : null)),
    ])
      .then(([proposta, config]) => {
        setP(proposta);
        if (config) {
          setCompany({
            name: String(config.nome || DEFAULT_COMPANY_NAME),
            logoUrl: String(config.logoUrl || DEFAULT_COMPANY_LOGO_SRC),
          });
        }
      })
      .catch(() => {});
  }, [id]);

  async function gerarLink(regenerar = false) {
    setSharing(true);
    setMsg("");
    try {
      const res = await fetch(`/api/propostas/${id}/compartilhar`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ regenerar }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMsg(data.error || "Falha ao gerar link");
        return null;
      }
      setShareUrl(data.url);
      setP((prev) =>
        prev
          ? { ...prev, status: data.status, shareToken: data.shareToken, validoAte: data.validoAte }
          : prev
      );
      return data.url as string;
    } catch {
      setMsg("Falha ao gerar link");
      return null;
    } finally {
      setSharing(false);
    }
  }

  async function copiarLink() {
    const url = shareUrl || (await gerarLink(false));
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setMsg("Link copiado.");
    } catch {
      setMsg(url);
    }
  }

  async function compartilharWhats() {
    if (!p) return;
    const url = shareUrl || (await gerarLink(false));
    const text = encodeURIComponent(
      `${company.name} — Proposta #${p.numero}\nCliente: ${p.clienteNome}\nValor: ${money(p.valorFinal)}${
        url ? `\n\nAbrir orçamento:\n${url}` : ""
      }`
    );
    window.open(`https://wa.me/?text=${text}`, "_blank");
  }

  async function aprovar() {
    const res = await fetch(`/api/propostas/${id}/aprovar`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ gerarOf }),
    });
    const data = await res.json();
    if (!res.ok) {
      setMsg(data.error || "Falha ao aprovar");
      return;
    }
    if (data.ofId) router.push("/producao");
    else {
      setMsg("Aprovada sem OF.");
      setP((prev) => (prev ? { ...prev, status: "aprovada" } : prev));
    }
  }

  if (!p) {
    return (
      <WizardShell propostaId={id} current="ficha" title="Ficha" subtitle="Carregando…">
        <Flex vertical align="center" gap={12} style={{ padding: 48 }}>
          <Spin />
          <Text type="secondary">Carregando ficha…</Text>
        </Flex>
      </WizardShell>
    );
  }

  return (
    <WizardShell
      propostaId={id}
      current="ficha"
      title="Ficha"
      subtitle="PDF, compartilhar e aprovar"
      wide
      actions={
        <span className="no-print">
          <StatusPill>{p.status}</StatusPill>
        </span>
      }
    >
      <PageSplit
        main={
          <Card>
            <Flex
              wrap
              align="flex-start"
              justify="space-between"
              gap={12}
              style={{ borderBottom: "1px solid var(--border)", paddingBottom: 16 }}
            >
              <Flex align="center" gap={12}>
                <CompanyMark name={company.name} logoUrl={company.logoUrl} size={48} />
                <div>
                  <Title level={4} style={{ margin: 0 }}>
                    {company.name}
                  </Title>
                  <Text type="secondary">Proposta #{p.numero}</Text>
                </div>
              </Flex>
              <StatusPill>{p.status}</StatusPill>
            </Flex>

            <Title level={5} style={{ marginTop: 20 }}>
              {p.clienteNome || "Cliente"}
            </Title>
            <Title level={2} className="tabular" style={{ margin: "8px 0 20px", color: "var(--brand-red)" }}>
              {money(p.valorFinal)}
            </Title>

            <Row gutter={[8, 4]}>
              {p.calcSnapshot?.bom?.slice(0, 16).map((b, i) => (
                <Col key={i} xs={24} md={12}>
                  <Text>{b.desc}</Text>
                  <Text type="secondary">
                    {" "}
                    — {b.quantidade} {b.unidade}
                  </Text>
                </Col>
              ))}
            </Row>

            <Text type="secondary" style={{ display: "block", marginTop: 24, fontSize: 12 }}>
              Validade e prazo conforme configurações da oficina.
              {p.validoAte
                ? ` Link válido até ${new Date(p.validoAte).toLocaleDateString("pt-BR")}.`
                : ""}
            </Text>
            {shareUrl ? (
              <Text
                className="no-print"
                style={{ display: "block", marginTop: 8, fontSize: 12, color: "var(--brand-red)", wordBreak: "break-all" }}
              >
                {shareUrl}
              </Text>
            ) : null}
          </Card>
        }
        side={
          <div className="no-print">
            <FormCard title="Ações">
              {p.status !== "aprovada" ? (
                <>
                  <Checkbox
                    checked={gerarOf}
                    onChange={(e) => setGerarOf(e.target.checked)}
                    style={{ marginBottom: 12 }}
                  >
                    Abrir ordem de produção ao aprovar
                  </Checkbox>
                  <Button type="primary" block onClick={() => void aprovar()}>
                    Aprovar{gerarOf ? " + OF" : ""}
                  </Button>
                </>
              ) : (
                <Button type="primary" block onClick={() => router.push("/producao")}>
                  Ver produção
                </Button>
              )}

              {msg ? <Alert type="info" message={msg} style={{ marginTop: 12 }} /> : null}

              <Space orientation="vertical" size={8} style={{ width: "100%", marginTop: 16 }}>
                <Button block icon={<PrinterOutlined />} onClick={() => router.push(`/propostas/${id}/documento`)}>
                  Proposta comercial
                </Button>
                <Button block onClick={() => window.open(`/api/propostas/${id}/pdf`, "_blank")}>
                  PDF personalizado
                </Button>
                <Button block icon={<PrinterOutlined />} onClick={() => window.print()}>
                  Imprimir ficha
                </Button>
                <Button
                  block
                  icon={<ShareAltOutlined />}
                  loading={sharing}
                  onClick={() => void copiarLink()}
                >
                  Copiar link do cliente
                </Button>
                <Button
                  block
                  icon={<WhatsAppOutlined />}
                  loading={sharing}
                  onClick={() => void compartilharWhats()}
                >
                  WhatsApp
                </Button>
                {shareUrl ? (
                  <Button block type="text" loading={sharing} onClick={() => void gerarLink(true)}>
                    Regenerar link
                  </Button>
                ) : null}
              </Space>
            </FormCard>
          </div>
        }
      />

      <WizardActions>
        <Button onClick={() => router.push(`/propostas/${id}/apuracao`)}>Voltar à apuração</Button>
        <Space style={{ marginInlineStart: "auto" }}>
          <Button type="text" onClick={() => router.push("/propostas")}>
            Lista de propostas
          </Button>
        </Space>
      </WizardActions>
    </WizardShell>
  );
}
