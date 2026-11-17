"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Button, Col, InputNumber, Row, Select, Space } from "antd";
import { WizardShell, WizardActions } from "@/components/propostas/WizardShell";
import { Field, FormSection } from "@/components/patterns";
import wizard from "@/data/seeds/wizard-porta-seed.json";

type Medidas = {
  larguraVaoM: number;
  alturaVaoM: number;
  posicaoEixo: string;
  tipoInstalacao: string;
  guiaCm: number;
  tubo: string;
  qtdPortas: number;
  ladoMotor: string;
  lamina: string;
  instalacaoR: number;
  freteR: number;
  soldaR: number;
  motorId: string;
};

const opts = (list: readonly (string | number)[]) =>
  list.map((o) => ({ value: o, label: String(o) }));

export default function MedidasPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [m, setM] = useState<Medidas>({
    larguraVaoM: wizard.porta.casoPrint.larguraVaoM,
    alturaVaoM: wizard.porta.casoPrint.alturaVaoM,
    posicaoEixo: wizard.porta.casoPrint.posicaoEixo,
    tipoInstalacao: wizard.porta.casoPrint.tipoInstalacao,
    guiaCm: wizard.porta.casoPrint.guiaCm,
    tubo: wizard.porta.tuboOpcoes[0],
    qtdPortas: 1,
    ladoMotor: "Direito",
    lamina: "Chapa 22 Fechada",
    instalacaoR: 1500,
    freteR: 350,
    soldaR: 280,
    motorId: "ac_200",
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(`/api/propostas/${id}`)
      .then((r) => r.json())
      .then((p) => {
        if (p?.dados?.medidas) setM((prev) => ({ ...prev, ...p.dados.medidas }));
      })
      .catch(() => {});
  }, [id]);

  async function salvarContinuar() {
    setLoading(true);
    await fetch(`/api/propostas/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ dadosPatch: { medidas: m } }),
    });
    setLoading(false);
    router.push(`/propostas/${id}/acabamento`);
  }

  function set<K extends keyof Medidas>(key: K, value: Medidas[K]) {
    setM((prev) => ({ ...prev, [key]: value }));
  }

  const laminaOptions = [
    ...wizard.porta.laminaOpcoes.lisaFechada.map((o) => ({
      value: `${o} Fechada`,
      label: `${o} Fechada`,
    })),
    ...wizard.porta.laminaOpcoes.transvision.map((o) => ({
      value: `${o} Transvision`,
      label: `${o} Transvision`,
    })),
  ];

  return (
    <WizardShell
      propostaId={id}
      current="medidas"
      title="Medidas"
      subtitle="Vão, instalação e custos da peça."
    >
      <FormSection title="Vão">
        <Row gutter={16}>
          <Col xs={24} md={8}>
            <Field label="Largura do vão (m)">
              <InputNumber
                step={0.01}
                min={0}
                decimalSeparator=","
                value={m.larguraVaoM}
                onChange={(v) => set("larguraVaoM", Number(v ?? 0))}
                style={{ width: "100%" }}
              />
            </Field>
          </Col>
          <Col xs={24} md={8}>
            <Field label="Altura do vão (m)">
              <InputNumber
                step={0.01}
                min={0}
                decimalSeparator=","
                value={m.alturaVaoM}
                onChange={(v) => set("alturaVaoM", Number(v ?? 0))}
                style={{ width: "100%" }}
              />
            </Field>
          </Col>
          <Col xs={24} md={8}>
            <Field label="Qtd. de portas">
              <InputNumber
                min={1}
                value={m.qtdPortas}
                onChange={(v) => set("qtdPortas", Number(v ?? 1))}
                style={{ width: "100%" }}
              />
            </Field>
          </Col>
        </Row>
      </FormSection>

      <FormSection title="Instalação">
        <Row gutter={16}>
          <Col xs={24} md={12}>
            <Field label="Posição do eixo">
              <Select
                value={m.posicaoEixo}
                onChange={(v) => set("posicaoEixo", v)}
                options={opts(wizard.porta.posicaoEixoOpcoes)}
                style={{ width: "100%" }}
              />
            </Field>
          </Col>
          <Col xs={24} md={12}>
            <Field label="Tipo de instalação">
              <Select
                value={m.tipoInstalacao}
                onChange={(v) => set("tipoInstalacao", v)}
                options={opts(wizard.porta.tipoInstalacaoOpcoes)}
                style={{ width: "100%" }}
              />
            </Field>
          </Col>
          <Col xs={24} md={12}>
            <Field label="Guia (cm)">
              <Select
                value={m.guiaCm}
                onChange={(v) => set("guiaCm", Number(v))}
                options={opts(wizard.porta.guiaOpcoesCm)}
                style={{ width: "100%" }}
              />
            </Field>
          </Col>
          <Col xs={24} md={12}>
            <Field label="Tubo de afastamento">
              <Select
                value={m.tubo}
                onChange={(v) => set("tubo", v)}
                options={opts(wizard.porta.tuboOpcoes)}
                style={{ width: "100%" }}
              />
            </Field>
          </Col>
          <Col xs={24} md={12}>
            <Field label="Lâmina">
              <Select
                value={m.lamina}
                onChange={(v) => set("lamina", v)}
                options={laminaOptions}
                style={{ width: "100%" }}
              />
            </Field>
          </Col>
          <Col xs={24} md={12}>
            <Field label="Lado do motor">
              <Select
                value={m.ladoMotor}
                onChange={(v) => set("ladoMotor", v)}
                options={opts(wizard.porta.ladoMotorOpcoes)}
                style={{ width: "100%" }}
              />
            </Field>
          </Col>
        </Row>
      </FormSection>

      <FormSection title="Custos extras">
        <Row gutter={16}>
          <Col xs={24} md={8}>
            <Field label="Instalação (R$)">
              <InputNumber
                min={0}
                step={0.01}
                decimalSeparator=","
                value={m.instalacaoR}
                onChange={(v) => set("instalacaoR", Number(v ?? 0))}
                style={{ width: "100%" }}
              />
            </Field>
          </Col>
          <Col xs={24} md={8}>
            <Field label="Frete (R$)">
              <InputNumber
                min={0}
                step={0.01}
                decimalSeparator=","
                value={m.freteR}
                onChange={(v) => set("freteR", Number(v ?? 0))}
                style={{ width: "100%" }}
              />
            </Field>
          </Col>
          <Col xs={24} md={8}>
            <Field label="Solda (R$)">
              <InputNumber
                min={0}
                step={0.01}
                decimalSeparator=","
                value={m.soldaR}
                onChange={(v) => set("soldaR", Number(v ?? 0))}
                style={{ width: "100%" }}
              />
            </Field>
          </Col>
        </Row>
      </FormSection>

      <WizardActions>
        <Button onClick={() => router.push("/propostas/nova")}>Voltar</Button>
        <Space style={{ marginInlineStart: "auto" }}>
          <Button type="primary" loading={loading} onClick={() => void salvarContinuar()}>
            Continuar
          </Button>
        </Space>
      </WizardActions>
    </WizardShell>
  );
}
