"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import {
  Alert,
  Button,
  Card,
  Descriptions,
  Divider,
  Flex,
  Result,
  Space,
  Spin,
  Typography,
} from "antd";
import { CompanyMark } from "@/components/Brand";
import { PRODUCT_ATTRIBUTION } from "@/lib/branding";
import { SimpleList } from "@/components/ui/SimpleList";
import type { PublicOrcamentoPayload } from "@/models/services/publicOrcamento";

const { Text, Title } = Typography;

function money(n: number) {
  return n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function formatDate(iso: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("pt-BR");
}

function listFromJson(value: unknown): string[] {
  if (Array.isArray(value)) return value.map(String).filter(Boolean);
  if (typeof value === "string" && value.trim()) return [value];
  return [];
}

export default function PublicOrcamentoPage() {
  const { token } = useParams<{ token: string }>();
  const [data, setData] = useState<PublicOrcamentoPayload | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [approving, setApproving] = useState(false);
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/o/${token}`);
      const json = await res.json();
      if (!res.ok && !json.estado) {
        setError(json.error || "Não foi possível abrir o orçamento.");
        setData(null);
        return;
      }
      if (json.error && !json.numero) {
        setError(json.error);
        setData(null);
        return;
      }
      setData(json as PublicOrcamentoPayload);
    } catch {
      setError("Falha ao carregar o orçamento.");
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  async function aprovar() {
    setApproving(true);
    setMsg("");
    try {
      const res = await fetch(`/api/o/${token}/aprovar`, { method: "POST" });
      const json = await res.json();
      if (!res.ok) {
        setMsg(json.error || "Não foi possível aprovar.");
        if (json.estado === "expirado" || res.status === 410) await load();
        return;
      }
      setMsg("Orçamento aprovado. Obrigado!");
      await load();
    } catch {
      setMsg("Falha ao aprovar. Tente novamente.");
    } finally {
      setApproving(false);
    }
  }

  if (loading) {
    return (
      <Flex align="center" justify="center" style={{ minHeight: "100dvh" }}>
        <Spin tip="Carregando orçamento…" size="large">
          <div style={{ padding: 24 }} />
        </Spin>
      </Flex>
    );
  }

  if (error || !data) {
    return (
      <Flex align="center" justify="center" style={{ minHeight: "100dvh", padding: 16 }}>
        <Result status="warning" title="Orçamento indisponível" subTitle={error || "Link inválido."} />
      </Flex>
    );
  }

  const formas = listFromJson(data.empresa.formasPagamento);
  const condicoes = listFromJson(data.empresa.condicoesPagamento);
  const canApprove = data.estado === "ativo";

  const condicoesItems = [
    { key: "validade", label: "Validade", children: `${data.validadeDias} dias` },
    ...(data.empresa.prazoEntregaPadrao
      ? [
          {
            key: "prazo",
            label: "Prazo de entrega",
            children: data.empresa.prazoEntregaPadrao,
          },
        ]
      : []),
    ...(formas.length > 0
      ? [{ key: "formas", label: "Pagamento", children: formas.join(", ") }]
      : []),
    ...(condicoes.length > 0
      ? [{ key: "condicoes", label: "Condições", children: condicoes.join(", ") }]
      : []),
  ];

  return (
    <main style={{ minHeight: "100dvh", padding: "32px 16px 20px" }}>
      <div style={{ maxWidth: 560, margin: "0 auto" }}>
        <Flex align="center" gap={12} style={{ marginBottom: 20 }}>
          {data.empresa.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={data.empresa.logoUrl}
              alt={data.empresa.nome}
              style={{ height: 48, maxWidth: 180, objectFit: "contain" }}
            />
          ) : (
            <CompanyMark name={data.empresa.nome} logoUrl={null} size={48} />
          )}
          <div style={{ minWidth: 0 }}>
            <Title level={4} style={{ margin: 0 }}>
              {data.empresa.nome}
            </Title>
            {data.empresa.cnpj ? (
              <Text type="secondary" style={{ fontSize: 12, display: "block" }}>
                CNPJ {data.empresa.cnpj}
              </Text>
            ) : null}
            <Text type="secondary" style={{ fontSize: 13 }}>
              {[data.empresa.whatsapp || data.empresa.telefone, data.empresa.email]
                .filter(Boolean)
                .join(" · ")}
            </Text>
          </div>
        </Flex>

        <Card style={{ marginBottom: 16 }}>
          <Text style={{ color: "var(--brand-red)", fontSize: 12, textTransform: "uppercase", letterSpacing: "0.05em" }}>
            Orçamento #{data.numero}
          </Text>
          <Title level={5} style={{ marginTop: 4, marginBottom: 12 }}>
            {data.clienteNome || "Cliente"}
          </Title>
          <Title level={2} className="tabular" style={{ margin: 0, color: "var(--brand-red)" }}>
            {money(data.valorFinal)}
          </Title>
          <Text type="secondary" style={{ display: "block", marginTop: 8 }}>
            Válido até {formatDate(data.validoAte)}
            {data.estado === "expirado" ? " · Expirado" : null}
            {data.estado === "aprovada" ? " · Aprovado" : null}
            {data.estado === "recusada" ? " · Recusado" : null}
          </Text>
        </Card>

        <Card title="Itens" style={{ marginBottom: 16 }}>
          <SimpleList
            items={data.itens}
            renderItem={(item) => (
              <>
                <div>
                  <Text strong style={{ display: "block" }}>
                    {item.nome}
                  </Text>
                  <Text type="secondary">
                    {item.qtd} × {money(item.valorUnitario)}
                  </Text>
                </div>
                <Text strong className="tabular">
                  {money(item.total)}
                </Text>
              </>
            )}
          />
          <Divider style={{ margin: "12px 0" }} />
          <Flex justify="space-between" align="center">
            <Text strong>Total</Text>
            <Title level={4} className="tabular" style={{ margin: 0, color: "var(--brand-red)" }}>
              {money(data.valorFinal)}
            </Title>
          </Flex>
          {data.observacoes ? (
            <Text type="secondary" style={{ display: "block", marginTop: 12 }}>
              Obs.: {data.observacoes}
            </Text>
          ) : null}
        </Card>

        <Card title="Condições comerciais" style={{ marginBottom: 16 }}>
          <Descriptions column={1} size="small" items={condicoesItems} />
        </Card>

        {canApprove ? (
          <Space orientation="vertical" size={8} style={{ width: "100%" }}>
            <Button type="primary" size="large" block loading={approving} onClick={() => void aprovar()}>
              Aprovar orçamento
            </Button>
            {msg ? <Alert type="info" message={msg} showIcon /> : null}
          </Space>
        ) : (
          <Alert
            type={data.estado === "aprovada" ? "success" : "warning"}
            showIcon
            message={
              data.estado === "aprovada"
                ? "Este orçamento já foi aprovado."
                : data.estado === "expirado"
                  ? "Este orçamento expirou. Solicite uma nova proposta."
                  : "Este orçamento foi recusado."
            }
          />
        )}
        {msg && !canApprove ? <Alert type="info" message={msg} style={{ marginTop: 8 }} showIcon /> : null}
        <footer style={{ paddingTop: 24, textAlign: "center" }}>
          <Text type="secondary" style={{ fontSize: 10, letterSpacing: "0.02em" }}>
            {PRODUCT_ATTRIBUTION}
          </Text>
        </footer>
      </div>
    </main>
  );
}
