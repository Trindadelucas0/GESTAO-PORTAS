"use client";

import { useEffect, useState } from "react";
import { Alert, Button, Col, Flex, InputNumber, Row, Select, Skeleton, Typography } from "antd";
import { FormCard } from "@/components/ModuleFrame";
import { money } from "@/lib/utils";
import { lucroEstimado } from "@/models/services/documento/lucro";
import { calcularTotaisDocumento } from "@/models/services/documento/totais";
import type { DocumentoApi } from "./tipos";

type Tipo = NonNullable<DocumentoApi["descontoTipo"]>;

export function ResumoComercialApuracao({ id }: { id: string }) {
  const [doc, setDoc] = useState<DocumentoApi | null>(null);
  const [tipo, setTipo] = useState<Tipo | null>(null);
  const [valor, setValor] = useState<number | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");
  const [salvo, setSalvo] = useState(false);

  function exibirDocumento(atual: DocumentoApi) {
    setDoc(atual);
    setTipo(atual.descontoTipo);
    setValor(atual.descontoTipo ? atual.descontoValor : null);
  }

  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/propostas/${id}/documento`, { signal: controller.signal })
      .then(async (resposta) => {
        const dados = await resposta.json();
        if (!resposta.ok) throw new Error(dados.error || "Não foi possível abrir os valores comerciais.");
        if (!controller.signal.aborted) exibirDocumento(dados);
      })
      .catch((falha: unknown) => {
        if (!controller.signal.aborted) setErro(falha instanceof Error ? falha.message : "Não foi possível abrir os valores comerciais.");
      });
    return () => controller.abort();
  }, [id]);

  const totais = doc && calcularTotaisDocumento(doc.itens, tipo, valor);
  const custoVariavel = totais && doc && (doc.tipo === "materiais" || doc.tipo === "servicos")
    ? (() => {
        const aliquota = Math.max(0, doc.impostoEstimadoPct) / 100;
        const base = totais.total / (1 + aliquota);
        return (totais.total - base) + base * Math.max(0, doc.comissaoEstimadoPct) / 100;
      })()
    : 0;
  const custoTotal = doc?.custoParaLucro === null || doc?.custoParaLucro === undefined
    ? null
    : doc.custoParaLucro + custoVariavel;
  const lucro = totais ? lucroEstimado(totais.total, custoTotal) : null;
  const invalido = tipo && valor !== null && (valor < 0 || valor > (tipo === "PERCENTUAL" ? 100 : (totais?.subtotal ?? 0)));

  async function salvar() {
    setSalvando(true);
    setSalvo(false);
    setErro("");
    try {
      const resposta = await fetch(`/api/propostas/${id}/documento`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ descontoTipo: tipo, descontoValor: tipo ? (valor ?? 0) : 0 }),
      });
      const dados = await resposta.json();
      if (!resposta.ok) throw new Error(dados.error || "Não foi possível salvar o desconto.");
      exibirDocumento(dados);
      setSalvo(true);
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : "Não foi possível salvar o desconto.");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <section id="resumo-comercial" className="no-print" aria-label="Resumo comercial">
      <FormCard title="Resumo comercial">
        <Flex vertical gap={16}>
          {erro && <Alert type="error" showIcon message={erro} />}
          {!doc && !erro && <Skeleton active paragraph={{ rows: 1 }} />}
          {doc && totais && <>
            <Row gutter={[16, 12]} align="bottom">
              <Col xs={24} sm={8}>
                <label htmlFor="apuracao-tipo-desconto">Desconto</label>
                <Select<Tipo | "SEM_DESCONTO">
                  id="apuracao-tipo-desconto"
                  value={tipo ?? "SEM_DESCONTO"}
                  disabled={!doc.editavel || salvando}
                  style={{ width: "100%" }}
                  options={[
                    { value: "SEM_DESCONTO", label: "Sem desconto" },
                    { value: "PERCENTUAL", label: "Percentual" },
                    { value: "FIXO", label: "Valor fixo" },
                  ]}
                  onChange={(novo) => { setTipo(novo === "SEM_DESCONTO" ? null : novo); setValor(null); setSalvo(false); }}
                />
              </Col>
              <Col xs={24} sm={8}>
                <label htmlFor="apuracao-valor-desconto">Valor do desconto</label>
                <InputNumber
                  id="apuracao-valor-desconto"
                  value={valor}
                  onChange={(novo) => { setValor(novo); setSalvo(false); }}
                  disabled={!doc.editavel || !tipo || salvando}
                  status={invalido ? "error" : undefined}
                  inputMode="decimal"
                  precision={2}
                  step={0.01}
                  decimalSeparator=","
                  prefix={tipo === "FIXO" ? "R$" : undefined}
                  suffix={tipo === "PERCENTUAL" ? "%" : undefined}
                  style={{ width: "100%" }}
                />
              </Col>
              {doc.editavel && <Col xs={24} sm={8}>
                <Button type="primary" loading={salvando} disabled={Boolean(invalido)} onClick={() => void salvar()}>
                  Salvar desconto
                </Button>
              </Col>}
            </Row>
            {invalido && <Alert type="warning" showIcon message={tipo === "PERCENTUAL"
              ? "Informe um desconto entre 0% e 100%."
              : `Informe um desconto entre R$ 0,00 e ${money(totais.subtotal)}.`} />}
            {salvo && <Typography.Text type="success" role="status">Desconto salvo no PDF.</Typography.Text>}
            <Row gutter={[16, 12]} aria-live="polite">
              <Col xs={12} md={6}><Flex vertical>Subtotal<Typography.Text strong>{money(totais.subtotal)}</Typography.Text></Flex></Col>
              <Col xs={12} md={6}><Flex vertical>Desconto aplicado<Typography.Text strong>{invalido ? "—" : money(totais.desconto)}</Typography.Text></Flex></Col>
              <Col xs={12} md={6}><Flex vertical>Total do PDF<Typography.Text strong>{invalido ? "—" : money(totais.total)}</Typography.Text></Flex></Col>
              <Col xs={12} md={6}><Flex vertical>
                {lucro !== null && lucro < 0 && !invalido ? "Prejuízo estimado" : "Lucro estimado"}
                <Typography.Text strong type={lucro !== null && lucro < 0 && !invalido ? "danger" : undefined}>
                  {invalido ? "—" : lucro === null ? "Indisponível" : money(Math.abs(lucro))}
                </Typography.Text>
              </Flex></Col>
            </Row>
            {lucro === null ? (
              <Alert
                type="warning"
                showIcon
                message="Não foi possível concluir a estimativa"
                description={doc.pendenciasCusto.length
                  ? `Informe os custos pendentes: ${doc.pendenciasCusto.join(", ")}.`
                  : "Confira os itens e os custos da proposta."}
                action={doc.editavel && <Button
                  type="link"
                  href={doc.tipo === "peca_completa" || doc.tipo === "revendedor"
                    ? `/propostas/${id}/apuracao`
                    : `/propostas/${id}/documento`}
                >
                  {doc.tipo === "peca_completa" || doc.tipo === "revendedor" ? "Recalcular apuração" : "Informar custos dos itens"}
                </Button>}
              />
            ) : (
              <Typography.Text type="secondary">
                Lucro de uso interno, calculado com os custos dos itens, impostos e comissão aplicáveis.
              </Typography.Text>
            )}
          </>}
        </Flex>
      </FormCard>
    </section>
  );
}
