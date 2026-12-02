"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Button, Col, Input, Row, Select, Space, Switch, Typography } from "antd";
import { WizardShell, WizardActions } from "@/components/propostas/WizardShell";
import { Field, FormSection } from "@/components/patterns";
import wizard from "@/data/seeds/wizard-porta-seed.json";

const { Text } = Typography;

type Acab = {
  acabamento: string;
  travaLaminas: boolean;
  soleira: boolean;
  fitaPvc: boolean;
  corFita: string;
  borrachaSoleira: boolean;
  central220v: boolean;
  obsInternas: string;
};

const EXTRAS = [
  ["travaLaminas", "Trava-lâminas"],
  ["soleira", "Soleira"],
  ["fitaPvc", "Fita PVC"],
  ["borrachaSoleira", "Borracha soleira"],
  ["central220v", "Central 220 V avulsa (quando não vem no kit)"],
] as const;

export default function AcabamentoPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [a, setA] = useState<Acab>({
    acabamento: wizard.acabamento.acabamentoOpcoes[0],
    travaLaminas: true,
    soleira: true,
    fitaPvc: true,
    corFita: "Preto",
    borrachaSoleira: true,
    central220v: true,
    obsInternas: "",
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`/api/propostas/${id}`)
      .then((r) => r.json())
      .then((p) => {
        if (p?.dados?.acabamento) setA((prev) => ({ ...prev, ...p.dados.acabamento }));
      })
      .catch(() => {});
  }, [id]);

  async function verApuracao() {
    setLoading(true);
    await fetch(`/api/propostas/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ dadosPatch: { acabamento: a } }),
    });
    await fetch(`/api/propostas/${id}/calcular`, { method: "POST" });
    setLoading(false);
    router.push(`/propostas/${id}/apuracao`);
  }

  return (
    <WizardShell
      propostaId={id}
      current="acabamento"
      title="Acabamento"
      subtitle="Superfície e extras da peça."
    >
      <FormSection title="Tipo de acabamento">
        <Select
          value={a.acabamento}
          onChange={(v) => setA({ ...a, acabamento: v })}
          style={{ width: "100%", maxWidth: 420 }}
          options={wizard.acabamento.acabamentoOpcoes.map((o) => ({ value: o, label: o }))}
        />
      </FormSection>

      <FormSection title="Extras">
        <Row gutter={[12, 12]}>
          {EXTRAS.map(([key, label]) => (
            <Col key={key} xs={24} sm={12}>
              <Space
                align="center"
                style={{
                  width: "100%",
                  justifyContent: "space-between",
                  border: "1px solid var(--border)",
                  borderRadius: 6,
                  padding: "8px 12px",
                }}
              >
                <Text>{label}</Text>
                <Switch
                  checked={Boolean(a[key])}
                  onChange={(checked) => setA({ ...a, [key]: checked })}
                />
              </Space>
            </Col>
          ))}
        </Row>

        {a.fitaPvc ? (
          <div style={{ marginTop: 16, maxWidth: 280 }}>
            <Field label="Cor da fita">
              <Select
                value={a.corFita}
                onChange={(v) => setA({ ...a, corFita: v })}
                style={{ width: "100%" }}
                options={wizard.acabamento.fitaPvc.cores.map((c) => ({ value: c, label: c }))}
              />
            </Field>
          </div>
        ) : null}
      </FormSection>

      <FormSection title="Observações internas">
        <Field label="Só oficina (não vai no PDF do cliente)">
          <Input.TextArea
            rows={3}
            value={a.obsInternas}
            onChange={(e) => setA({ ...a, obsInternas: e.target.value })}
            placeholder="Anotações para a produção…"
          />
        </Field>
      </FormSection>

      <WizardActions>
        <Button onClick={() => router.push(`/propostas/${id}/medidas`)}>Voltar</Button>
        <Space style={{ marginInlineStart: "auto" }}>
          <Button type="primary" loading={loading} onClick={() => void verApuracao()}>
            Ver apuração
          </Button>
        </Space>
      </WizardActions>
    </WizardShell>
  );
}
