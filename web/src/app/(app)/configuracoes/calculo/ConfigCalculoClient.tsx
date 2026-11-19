"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Button,
  Checkbox,
  Col,
  Input,
  InputNumber,
  Modal,
  Row,
  Space,
  Table,
  Tabs,
  Typography,
} from "antd";
import { DeleteOutlined, LeftOutlined, PlusOutlined } from "@ant-design/icons";
import { ModuleFrame, FormCard, PageSplit, ActionBar } from "@/components/ModuleFrame";
import { Field } from "@/components/patterns";
import { useFeedback } from "@/lib/feedback";
import type { RegraCalculoJson } from "@/models/calc/mergeRegraCalculo";

const { Text } = Typography;

type Tab = "faixas" | "matriz" | "params" | "servicos";

const GUIA_COLS = ["5", "6", "7", "9", "12"];

type MatrizRow = { key: string; tipo: string; row: Record<string, number> };

export default function ConfigCalculoClient({
  initial,
  seed,
}: {
  initial: RegraCalculoJson;
  seed: RegraCalculoJson;
}) {
  const feedback = useFeedback();
  const [tab, setTab] = useState<Tab>("faixas");
  const [regra, setRegra] = useState<RegraCalculoJson>(initial);
  const [saving, setSaving] = useState(false);
  const [restoreOpen, setRestoreOpen] = useState(false);

  useEffect(() => {
    setRegra(initial);
  }, [initial]);

  async function salvar() {
    setSaving(true);
    try {
      const res = await fetch("/api/ajustes", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ regraCalculo: regra, onlyRegra: true }),
      });
      if (res.ok) {
        feedback.success("Regras salvas. Recalcule propostas em aberto na Apuração.");
      } else {
        feedback.error("Erro ao salvar.");
      }
    } finally {
      setSaving(false);
    }
  }

  const motorFaixas = regra.motorFaixas || [];
  const eixoFaixas = regra.eixoFaixas || [];
  const matriz = (regra.ajustesLarguraCm || {}) as Record<string, Record<string, number>>;
  const serv = regra.servicosPadrao || { instalacao: 1500, frete: 350, solda: 280 };

  const matrizRows: MatrizRow[] = Object.entries(matriz).map(([tipo, row]) => ({
    key: tipo,
    tipo,
    row,
  }));

  const faixasTab = (
    <PageSplit
      main={
        <FormCard title="Motor por área (m²)">
          <Space orientation="vertical" size={8} style={{ width: "100%" }}>
            {motorFaixas.map((f, i) => (
              <Row key={i} gutter={8} align="bottom">
                <Col xs={12} md={4}>
                  <Field label="De">
                    <InputNumber
                      value={f.de}
                      step={0.1}
                      decimalSeparator=","
                      onChange={(v) => {
                        const next = [...motorFaixas];
                        next[i] = { ...f, de: Number(v ?? 0) };
                        setRegra({ ...regra, motorFaixas: next });
                      }}
                      style={{ width: "100%" }}
                    />
                  </Field>
                </Col>
                <Col xs={12} md={4}>
                  <Field label="Até">
                    <InputNumber
                      value={f.ate}
                      step={0.1}
                      decimalSeparator=","
                      onChange={(v) => {
                        const next = [...motorFaixas];
                        next[i] = { ...f, ate: Number(v ?? 0) };
                        setRegra({ ...regra, motorFaixas: next });
                      }}
                      style={{ width: "100%" }}
                    />
                  </Field>
                </Col>
                <Col xs={12} md={7}>
                  <Field label="Motor">
                    <Input
                      value={f.motor}
                      onChange={(e) => {
                        const next = [...motorFaixas];
                        next[i] = { ...f, motor: e.target.value };
                        setRegra({ ...regra, motorFaixas: next });
                      }}
                    />
                  </Field>
                </Col>
                <Col xs={9} md={6}>
                  <Field label="Id">
                    <Input
                      value={f.motorId}
                      onChange={(e) => {
                        const next = [...motorFaixas];
                        next[i] = { ...f, motorId: e.target.value };
                        setRegra({ ...regra, motorFaixas: next });
                      }}
                    />
                  </Field>
                </Col>
                <Col xs={3} md={3}>
                  <Button
                    danger
                    type="text"
                    icon={<DeleteOutlined />}
                    style={{ marginBottom: 16 }}
                    onClick={() =>
                      setRegra({ ...regra, motorFaixas: motorFaixas.filter((_, j) => j !== i) })
                    }
                  />
                </Col>
              </Row>
            ))}
          </Space>
          <Button
            type="dashed"
            icon={<PlusOutlined />}
            block
            onClick={() =>
              setRegra({
                ...regra,
                motorFaixas: [
                  ...motorFaixas,
                  { de: 0, ate: 10, motor: "AC 200kg", motorId: `ac_${Date.now()}` },
                ],
              })
            }
          >
            Faixa motor
          </Button>
        </FormCard>
      }
      side={
        <FormCard title="Eixo por área">
          <Space orientation="vertical" size={12} style={{ width: "100%" }}>
            {eixoFaixas.map((f, i) => (
              <div key={i}>
                <Row gutter={8}>
                  <Col span={12}>
                    <Field label="De">
                      <InputNumber
                        value={f.de}
                        onChange={(v) => {
                          const next = [...eixoFaixas];
                          next[i] = { ...f, de: Number(v ?? 0) };
                          setRegra({ ...regra, eixoFaixas: next });
                        }}
                        style={{ width: "100%" }}
                      />
                    </Field>
                  </Col>
                  <Col span={12}>
                    <Field label="Até">
                      <InputNumber
                        value={f.ate}
                        onChange={(v) => {
                          const next = [...eixoFaixas];
                          next[i] = { ...f, ate: Number(v ?? 0) };
                          setRegra({ ...regra, eixoFaixas: next });
                        }}
                        style={{ width: "100%" }}
                      />
                    </Field>
                  </Col>
                </Row>
                <Field label="Eixo">
                  <Input
                    value={f.eixo}
                    onChange={(e) => {
                      const next = [...eixoFaixas];
                      next[i] = { ...f, eixo: e.target.value };
                      setRegra({ ...regra, eixoFaixas: next });
                    }}
                  />
                </Field>
                <Button
                  danger
                  type="text"
                  size="small"
                  icon={<DeleteOutlined />}
                  onClick={() =>
                    setRegra({ ...regra, eixoFaixas: eixoFaixas.filter((_, j) => j !== i) })
                  }
                >
                  Remover
                </Button>
              </div>
            ))}
          </Space>
          <Button
            type="dashed"
            icon={<PlusOutlined />}
            block
            style={{ marginTop: 12 }}
            onClick={() =>
              setRegra({
                ...regra,
                eixoFaixas: [...eixoFaixas, { de: 0, ate: 20, eixo: '4,5" — 114mm' }],
              })
            }
          >
            Faixa eixo
          </Button>
        </FormCard>
      }
    />
  );

  const matrizTab = (
    <FormCard title="Ajuste largura (cm) — instalação × guia">
      <Table<MatrizRow>
        dataSource={matrizRows}
        rowKey="key"
        size="small"
        pagination={false}
        scroll={{ x: 600 }}
        columns={[
          {
            title: "Tipo",
            dataIndex: "tipo",
            render: (t: string) => (
              <Text style={{ textTransform: "capitalize" }}>{t.replaceAll("_", " ")}</Text>
            ),
          },
          ...GUIA_COLS.map((g) => ({
            title: `${g} cm`,
            key: g,
            width: 110,
            render: (_: unknown, r: MatrizRow) => (
              <InputNumber
                size="small"
                value={r.row[g] ?? 0}
                onChange={(v) =>
                  setRegra({
                    ...regra,
                    ajustesLarguraCm: {
                      ...matriz,
                      [r.tipo]: { ...r.row, [g]: Number(v ?? 0) },
                    },
                  })
                }
                style={{ width: "100%" }}
              />
            ),
          })),
        ]}
      />
    </FormCard>
  );

  const paramsTab = (
    <Row gutter={[16, 16]} align="top">
      <Col xs={24} md={12}>
        <FormCard title="Técnicos">
          <Row gutter={16}>
            <Col xs={24} sm={12}>
              <Field label="Offset eixo (cm)">
                <InputNumber
                  value={Number(regra.offsetEixoCm ?? 0)}
                  onChange={(v) => setRegra({ ...regra, offsetEixoCm: Number(v ?? 0) })}
                  style={{ width: "100%" }}
                />
              </Field>
            </Col>
            <Col xs={24} sm={12}>
              <Field label="Trava a cada N lâminas">
                <InputNumber
                  value={Number(regra.travaACada ?? 2)}
                  onChange={(v) => setRegra({ ...regra, travaACada: Number(v ?? 0) })}
                  style={{ width: "100%" }}
                />
              </Field>
            </Col>
            <Col xs={24} sm={12}>
              <Field label="Largura máx. eixo 114mm (m)">
                <InputNumber
                  step={0.01}
                  decimalSeparator=","
                  value={Number(regra.larguraMaxEixo114mm ?? 5.99)}
                  onChange={(v) => setRegra({ ...regra, larguraMaxEixo114mm: Number(v ?? 0) })}
                  style={{ width: "100%" }}
                />
              </Field>
            </Col>
            <Col xs={24} sm={12}>
              <Field label="Qtd tubo por porta">
                <InputNumber
                  value={Number(regra.tuboAfastamento?.qtdPorPorta ?? 2)}
                  onChange={(v) =>
                    setRegra({
                      ...regra,
                      tuboAfastamento: {
                        ...(regra.tuboAfastamento || {}),
                        qtdPorPorta: Number(v ?? 0),
                      },
                    })
                  }
                  style={{ width: "100%" }}
                />
              </Field>
            </Col>
          </Row>
          <Checkbox
            checked={Boolean(regra.usarTravaLaminas)}
            onChange={(e) => setRegra({ ...regra, usarTravaLaminas: e.target.checked })}
          >
            Usar trava de lâminas
          </Checkbox>
        </FormCard>
      </Col>
      <Col xs={24} md={12}>
        <FormCard title="Dica">
          <Text type="secondary">
            Após salvar, abra uma proposta em Apuração e clique em Recalcular para aplicar as novas
            regras.
          </Text>
        </FormCard>
      </Col>
    </Row>
  );

  const servicosTab = (
    <FormCard title="Serviços padrão do cálculo">
      <Row gutter={16} style={{ maxWidth: 560 }}>
        <Col xs={24} sm={8}>
          <Field label="Instalação R$">
            <InputNumber
              value={Number(serv.instalacao ?? 1500)}
              min={0}
              step={0.01}
              decimalSeparator=","
              onChange={(v) =>
                setRegra({ ...regra, servicosPadrao: { ...serv, instalacao: Number(v ?? 0) } })
              }
              style={{ width: "100%" }}
            />
          </Field>
        </Col>
        <Col xs={24} sm={8}>
          <Field label="Frete R$">
            <InputNumber
              value={Number(serv.frete ?? 350)}
              min={0}
              step={0.01}
              decimalSeparator=","
              onChange={(v) =>
                setRegra({ ...regra, servicosPadrao: { ...serv, frete: Number(v ?? 0) } })
              }
              style={{ width: "100%" }}
            />
          </Field>
        </Col>
        <Col xs={24} sm={8}>
          <Field label="Solda R$">
            <InputNumber
              value={Number(serv.solda ?? 280)}
              min={0}
              step={0.01}
              decimalSeparator=","
              onChange={(v) =>
                setRegra({ ...regra, servicosPadrao: { ...serv, solda: Number(v ?? 0) } })
              }
              style={{ width: "100%" }}
            />
          </Field>
        </Col>
      </Row>
    </FormCard>
  );

  return (
    <ModuleFrame
      title="Configuração de cálculo"
      subtitle="Edite faixas, matriz e parâmetros — o motor usa estes valores no orçamento."
      actions={
        <Link href="/configuracoes">
          <Button icon={<LeftOutlined />}>Gerais</Button>
        </Link>
      }
    >
      <Tabs
        activeKey={tab}
        onChange={(k) => setTab(k as Tab)}
        items={[
          { key: "faixas", label: "Faixas motor/eixo", children: faixasTab },
          { key: "matriz", label: "Matriz largura", children: matrizTab },
          { key: "params", label: "Parâmetros", children: paramsTab },
          { key: "servicos", label: "Serviços padrão", children: servicosTab },
        ]}
      />

      <ActionBar>
        <Button type="text" onClick={() => setRestoreOpen(true)}>
          Restaurar seed
        </Button>
        <Space style={{ marginInlineStart: "auto" }}>
          <Button type="primary" loading={saving} onClick={salvar}>
            Salvar regras
          </Button>
        </Space>
      </ActionBar>

      <Modal
        open={restoreOpen}
        onCancel={() => setRestoreOpen(false)}
        title="Restaurar regras padrão do seed?"
        okText="Restaurar"
        cancelText="Cancelar"
        onOk={() => {
          setRegra(structuredClone(seed));
          setRestoreOpen(false);
          feedback.info("Seed carregado — clique Salvar para gravar no banco.");
        }}
      >
        <p>
          Os valores em tela voltam ao seed. Clique em Salvar regras depois para gravar no banco.
        </p>
      </Modal>
    </ModuleFrame>
  );
}
