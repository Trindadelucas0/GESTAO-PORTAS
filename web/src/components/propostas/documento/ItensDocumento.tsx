"use client";

import { useEffect, useState } from "react";
import { AutoComplete, Button, Dropdown, Flex, Form, Input, InputNumber, Select, Typography } from "antd";
import { ArrowDownOutlined, ArrowUpOutlined, CopyOutlined, DeleteOutlined, MoreOutlined, PlusOutlined } from "@ant-design/icons";
import { money } from "@/lib/utils";
import type { ItemFormulario } from "./tipos";

const { Text } = Typography;

type Sugestao = {
  descricao: string;
  detalhe: string | null;
  unidade: string;
  valorUnitario: number;
  custoUnitario: number | null;
  materialId: string | null;
};

type MaterialCusto = { id: string; nome: string; unidade: string; custo: number };

export function ItensDocumento({ desabilitado, tipo }: { desabilitado?: boolean; tipo: string }) {
  const formulario = Form.useFormInstance();
  const itens = (Form.useWatch("itens", formulario) ?? []) as ItemFormulario[];
  const [materiais, setMateriais] = useState<MaterialCusto[]>([]);

  useEffect(() => {
    if (tipo !== "materiais" && tipo !== "servicos") return;
    const controller = new AbortController();
    fetch("/api/propostas/catalogo-custos", { signal: controller.signal })
      .then(async (resposta) => resposta.ok ? resposta.json() : [])
      .then((lista: MaterialCusto[]) => { if (!controller.signal.aborted) setMateriais(Array.isArray(lista) ? lista : []); })
      .catch(() => {});
    return () => controller.abort();
  }, [tipo]);

  return (
    <Form.List
      name="itens"
      rules={[
        {
          validator: async (_, valor: ItemFormulario[] | undefined) => {
            if (!valor?.some((item) => item?.descricao?.trim())) {
              throw new Error("Inclua pelo menos um item");
            }
          },
        },
      ]}
    >
      {(campos, { add, remove, move }, { errors }) => (
        <Flex vertical gap={10}>
          {campos.map((campo, indice) => {
            const item = itens[indice] ?? {};
            const totalLinha = Math.round(((item.quantidade ?? 0) * (item.valorUnitario ?? 0)) * 100) / 100;
            return (
              <div
                key={campo.key}
                style={{
                  border: "1px solid var(--border, #e5e7eb)",
                  borderRadius: 8,
                  padding: "10px 12px 2px",
                  background: "rgba(0,0,0,.02)",
                }}
              >
                <Flex gap={8} align="flex-start">
                  <div
                    style={{
                      minWidth: 26,
                      height: 26,
                      marginTop: 4,
                      borderRadius: 6,
                      display: "grid",
                      placeItems: "center",
                      fontSize: 12,
                      fontWeight: 600,
                      color: "var(--brand-red, #C62828)",
                      background: "var(--brand-red-soft, #FDECEC)",
                    }}
                  >
                    {String(indice + 1).padStart(2, "0")}
                  </div>
                  <Flex vertical style={{ flex: 1, minWidth: 0 }}>
                    <Form.Item name={[campo.name, "descricao"]} style={{ marginBottom: 6 }}>
                      <CampoDescricao
                        desabilitado={desabilitado}
                        aoEscolher={(sugestao) => {
                          const atual = (formulario.getFieldValue(["itens", campo.name]) ?? {}) as ItemFormulario;
                          formulario.setFieldValue(["itens", campo.name], {
                            ...atual,
                            descricao: sugestao.descricao,
                            unidade: sugestao.unidade || atual.unidade || "un",
                            valorUnitario: sugestao.valorUnitario,
                            custoUnitario: sugestao.custoUnitario ?? null,
                            materialId: sugestao.materialId ?? null,
                            detalhe: atual.detalhe || sugestao.detalhe || undefined,
                          });
                        }}
                      />
                    </Form.Item>
                    <Form.Item name={[campo.name, "detalhe"]} style={{ marginBottom: 8 }}>
                      <Input.TextArea
                        placeholder="Detalhe (medidas, motor, acabamento)"
                        autoSize={{ minRows: 1, maxRows: 4 }}
                        maxLength={1000}
                        disabled={desabilitado}
                      />
                    </Form.Item>
                    <Flex gap={8} wrap="wrap" align="flex-start">
                      <Form.Item name={[campo.name, "unidade"]} label="Un." style={{ marginBottom: 8, width: 88 }}>
                        <Input maxLength={10} disabled={desabilitado} />
                      </Form.Item>
                      <Form.Item name={[campo.name, "quantidade"]} label="Qtd." style={{ marginBottom: 8, width: 110 }}>
                        <InputNumber min={0} step={1} disabled={desabilitado} style={{ width: "100%" }} />
                      </Form.Item>
                      <Form.Item name={[campo.name, "valorUnitario"]} label="Valor unitário" style={{ marginBottom: 8, width: 160 }}>
                        <InputNumber min={0} step={0.01} disabled={desabilitado} style={{ width: "100%" }} decimalSeparator="," />
                      </Form.Item>
                      {(tipo === "materiais" || tipo === "servicos") && <>
                        <Form.Item name={[campo.name, "materialId"]} label="Custo do catálogo" style={{ marginBottom: 8, minWidth: 200, flex: 1 }}>
                          <Select
                            allowClear
                            showSearch
                            optionFilterProp="label"
                            placeholder="Vincular material (opcional)"
                            disabled={desabilitado}
                            options={materiais.map((material) => ({
                              value: material.id,
                              label: `${material.nome} · ${material.unidade} · custo ${money(material.custo)}`,
                            }))}
                            onChange={(materialId: string | undefined) => {
                              const material = materiais.find((item) => item.id === materialId);
                              formulario.setFieldValue(["itens", campo.name, "materialId"], materialId ?? null);
                              if (material) {
                                formulario.setFieldValue(["itens", campo.name, "custoUnitario"], material.custo > 0 ? material.custo : null);
                                formulario.setFieldValue(["itens", campo.name, "unidade"], material.unidade || item.unidade || "un");
                              }
                            }}
                          />
                        </Form.Item>
                        <Form.Item name={[campo.name, "custoUnitario"]} label="Custo unitário interno" style={{ marginBottom: 8, width: 180 }}>
                          <InputNumber
                            min={0}
                            step={0.01}
                            precision={2}
                            decimalSeparator=","
                            placeholder="Informe o custo"
                            disabled={desabilitado || Boolean(item.materialId)}
                            style={{ width: "100%" }}
                          />
                        </Form.Item>
                        {item.materialId && <Text type="secondary" style={{ fontSize: 12 }}>
                          Custo trazido do catálogo. Limpe o vínculo para informar outro custo interno.
                        </Text>}
                      </>}
                      <Flex vertical style={{ marginLeft: "auto", alignItems: "flex-end" }}>
                        <Text type="secondary" style={{ fontSize: 12 }}>
                          Total
                        </Text>
                        <Text strong className="tabular">
                          {money(totalLinha)}
                        </Text>
                      </Flex>
                    </Flex>
                  </Flex>
                  {!desabilitado ? (
                    <Dropdown
                      trigger={["click"]}
                      menu={{
                        items: [
                          { key: "subir", icon: <ArrowUpOutlined />, label: "Subir", disabled: indice === 0 },
                          { key: "descer", icon: <ArrowDownOutlined />, label: "Descer", disabled: indice === campos.length - 1 },
                          { key: "duplicar", icon: <CopyOutlined />, label: "Duplicar linha" },
                          { type: "divider" },
                          { key: "remover", icon: <DeleteOutlined />, label: "Remover", danger: true, disabled: campos.length === 1 },
                        ],
                        onClick: ({ key }) => {
                          if (key === "subir") move(indice, indice - 1);
                          if (key === "descer") move(indice, indice + 1);
                          if (key === "duplicar") add({ ...item }, indice + 1);
                          if (key === "remover") remove(campo.name);
                        },
                      }}
                    >
                      <Button type="text" icon={<MoreOutlined />} aria-label={`Ações do item ${indice + 1}`} />
                    </Dropdown>
                  ) : null}
                </Flex>
              </div>
            );
          })}
          {!desabilitado ? (
            <Button type="dashed" icon={<PlusOutlined />} onClick={() => add({ descricao: "", unidade: "un", quantidade: 1, valorUnitario: 0 })}>
              Adicionar item
            </Button>
          ) : null}
          <Form.ErrorList errors={errors} />
        </Flex>
      )}
    </Form.List>
  );
}

function CampoDescricao({
  value,
  onChange,
  desabilitado,
  aoEscolher,
}: {
  value?: string;
  onChange?: (valor: string) => void;
  desabilitado?: boolean;
  aoEscolher: (sugestao: Sugestao) => void;
}) {
  const [opcoes, setOpcoes] = useState<Sugestao[]>([]);

  async function buscar(texto: string) {
    onChange?.(texto);
    if (texto.trim().length < 2) {
      setOpcoes([]);
      return;
    }
    const resposta = await fetch(`/api/propostas/itens/sugestoes?q=${encodeURIComponent(texto.trim())}`);
    if (!resposta.ok) return;
    setOpcoes((await resposta.json()) as Sugestao[]);
  }

  return (
    <AutoComplete
      value={value}
      disabled={desabilitado}
      options={opcoes.map((item) => ({
        value: item.descricao,
        label: (
          <Flex vertical>
            <span>{item.descricao}</span>
            <Text type="secondary" style={{ fontSize: 12 }}>
              {money(item.valorUnitario)} · {item.unidade}
            </Text>
          </Flex>
        ),
        item,
      }))}
      onSearch={(texto) => void buscar(texto)}
      onChange={(texto) => onChange?.(texto)}
      onSelect={(_texto, opcao) => {
        const sugestao = (opcao as { item?: Sugestao }).item;
        if (sugestao) aoEscolher(sugestao);
      }}
      style={{ width: "100%" }}
    >
      <Input placeholder="Descrição do item" maxLength={500} disabled={desabilitado} />
    </AutoComplete>
  );
}
