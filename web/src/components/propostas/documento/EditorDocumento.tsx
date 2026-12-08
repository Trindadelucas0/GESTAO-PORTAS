"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  Alert,
  Button,
  Card,
  Col,
  Divider,
  Dropdown,
  Flex,
  Form,
  Input,
  InputNumber,
  Row,
  Segmented,
  Select,
  Space,
  Spin,
  Typography,
} from "antd";
import type { MenuProps } from "antd";
import {
  CheckCircleOutlined,
  CloseCircleOutlined,
  CopyOutlined,
  DownloadOutlined,
  DownOutlined,
  EditOutlined,
  EyeOutlined,
  FieldTimeOutlined,
  FileTextOutlined,
  SaveOutlined,
  SendOutlined,
  UnorderedListOutlined,
  UserOutlined,
} from "@ant-design/icons";
import { WizardShell } from "@/components/propostas/WizardShell";
import { StatusPill } from "@/components/ModuleFrame";
import { useAtraso, useEhMovel } from "@/hooks/useTela";
import { useFeedback } from "@/lib/feedback";
import { money } from "@/lib/utils";
import { lucroEstimado } from "@/models/services/documento/lucro";
import { ItensDocumento } from "./ItensDocumento";
import { PreviaPdf } from "./PreviaPdf";
import { SeletorCor } from "./SeletorCor";
import { UploadLogoDocumento } from "./UploadLogoDocumento";
import {
  STATUS_LABEL,
  corpoDaProposta,
  totaisDoFormulario,
  valoresDaApi,
  type DocumentoApi,
  type ValoresProposta,
} from "./tipos";

const { Text } = Typography;

type ClienteOpcao = { id: string; nome: string; telefone?: string; email?: string; cidade?: string; dados?: { cpfCnpj?: string; endereco?: string; bairro?: string; uf?: string; cep?: string } };

export function EditorDocumento() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const feedback = useFeedback();
  const [formulario] = Form.useForm<ValoresProposta>();
  const [doc, setDoc] = useState<DocumentoApi | null>(null);
  const [clientes, setClientes] = useState<ClienteOpcao[]>([]);
  const [aba, setAba] = useState<"editar" | "visualizar">("editar");
  const [salvando, setSalvando] = useState(false);
  const [logoUrl, setLogoUrl] = useState("");
  const [logoVersao, setLogoVersao] = useState(0);
  const [erro, setErro] = useState("");
  const ehMovel = useEhMovel();

  async function carregar(sugerir = false) {
    const resposta = await fetch(`/api/propostas/${id}/documento${sugerir ? "?sugerir=1" : ""}`);
    const dados = await resposta.json();
    if (!resposta.ok) throw new Error(dados.error || "Não foi possível abrir a proposta");
    const atual = dados as DocumentoApi;
    if (!sugerir) setDoc(atual);
    setLogoUrl(atual.logoUrl || "");
    const valores = valoresDaApi(atual);
    formulario.setFieldsValue(valores);
    return atual;
  }

  useEffect(() => {
    carregar().catch((falha: unknown) => setErro(falha instanceof Error ? falha.message : "Falha ao carregar"));
    fetch("/api/clientes")
      .then((resposta) => (resposta.ok ? resposta.json() : []))
      .then((lista: ClienteOpcao[]) => setClientes(Array.isArray(lista) ? lista : []))
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const valores = Form.useWatch([], formulario) as ValoresProposta | undefined;
  const modoCliente = Form.useWatch("modoCliente", formulario) ?? "cadastro";
  const descontoTipo = Form.useWatch("descontoTipo", formulario);
  const editavel = doc?.editavel ?? false;
  const documentoCarregado = doc !== null;
  useEffect(() => {
    if (!documentoCarregado || window.location.hash !== "#desconto") return;
    const secao = document.getElementById("desconto");
    secao?.focus({ preventScroll: true });
    secao?.scrollIntoView({ block: "center" });
  }, [documentoCarregado]);
  const totais = totaisDoFormulario(valores);
  const lucro = valores ? lucroEstimado(totais.total, doc?.custoParaLucro ?? null) : null;
  const corpo = useMemo(
    () => (doc ? corpoDaProposta({ ...(valores ?? { modoCliente: "cadastro" }) }, id, logoVersao) : null),
    [valores, id, logoVersao, doc],
  );
  const corpoPrevia = useAtraso(corpo, 700);

  async function salvar() {
    try {
      await formulario.validateFields();
    } catch {
      feedback.warning("Confira os campos destacados.");
      setAba("editar");
      return null;
    }
    setSalvando(true);
    try {
      const corpoAtual = corpoDaProposta(formulario.getFieldsValue(true) as ValoresProposta, id, logoVersao);
      const resposta = await fetch(`/api/propostas/${id}/documento`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(corpoAtual),
      });
      const dados = await resposta.json();
      if (!resposta.ok) throw new Error(dados.error || "Não foi possível salvar");
      setDoc(dados as DocumentoApi);
      feedback.success("Proposta comercial salva. A apuração da Denara não foi alterada.");
      return id;
    } catch (falha) {
      feedback.error(falha instanceof Error ? falha.message : "Falha ao salvar");
      return null;
    } finally {
      setSalvando(false);
    }
  }

  async function mudarSituacao(situacao: string, motivo?: string) {
    if (editavel && situacao !== "rascunho") {
      const salvo = await salvar();
      if (!salvo) return;
    }
    const resposta = await fetch(`/api/propostas/${id}/situacao`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ situacao, motivo }),
    });
    const dados = await resposta.json();
    if (!resposta.ok) {
      feedback.error(dados.error || "Não foi possível mudar a situação");
      return;
    }
    setDoc(dados as DocumentoApi);
    feedback.success("Situação atualizada.");
    router.refresh();
  }

  function recusar() {
    let motivo = "";
    feedback.modal.confirm({
      title: "Marcar proposta como recusada",
      content: (
        <Input.TextArea
          rows={3}
          maxLength={1000}
          placeholder="Motivo informado pelo cliente (opcional)"
          onChange={(evento) => {
            motivo = evento.target.value;
          }}
        />
      ),
      okText: "Marcar como recusada",
      okButtonProps: { danger: true },
      cancelText: "Voltar",
      onOk: () => mudarSituacao("recusada", motivo),
    });
  }

  function aprovarComercial() {
    feedback.modal.confirm({
      title: "Marcar como aprovada?",
      content:
        "Isso registra o aceite comercial. A ordem de produção continua sendo aberta na Apuração ou em Gestão, para não pular a regra da oficina.",
      okText: "Marcar aprovada",
      cancelText: "Voltar",
      onOk: () => mudarSituacao("aprovada"),
    });
  }

  async function duplicar() {
    const resposta = await fetch(`/api/propostas/${id}/duplicar`, { method: "POST" });
    const dados = await resposta.json();
    if (!resposta.ok) {
      feedback.error(dados.error || "Não foi possível duplicar");
      return;
    }
    feedback.success(`Cópia criada: proposta ${dados.numero}.`);
    router.push(`/propostas/${dados.id}/documento`);
  }

  function trazerApuracao() {
    feedback.modal.confirm({
      title: "Substituir o texto pelos dados da apuração?",
      content: "Título, escopo e itens voltam a sair das medidas, do acabamento e do valor final. Nada é gravado até você salvar.",
      okText: "Trazer da apuração",
      cancelText: "Voltar",
      onOk: async () => {
        try {
          const atual = await carregar(true);
          setDoc((prev) => (prev ? { ...prev, sugerido: true, custoParaLucro: atual.custoParaLucro } : atual));
          feedback.success("Itens e textos voltaram a sair da apuração. Salve para gravar.");
        } catch (falha) {
          feedback.error(falha instanceof Error ? falha.message : "Não foi possível trazer a apuração.");
        }
      },
    });
  }

  const situacao = doc?.status || "rascunho";
  const itensMenu: MenuProps["items"] = [
    ["rascunho", "pronta"].includes(situacao) && {
      key: "enviada",
      icon: <SendOutlined />,
      label: "Marcar como enviada",
      onClick: () => void mudarSituacao("enviado"),
    },
    ["rascunho", "pronta", "enviado"].includes(situacao) && {
      key: "aprovada",
      icon: <CheckCircleOutlined />,
      label: "Marcar como aprovada",
      onClick: aprovarComercial,
    },
    ["pronta", "enviado"].includes(situacao) && {
      key: "recusada",
      icon: <CloseCircleOutlined />,
      label: "Marcar como recusada",
      onClick: recusar,
    },
    ["pronta", "enviado"].includes(situacao) && {
      key: "expirada",
      icon: <FieldTimeOutlined />,
      label: "Marcar como expirada",
      onClick: () => void mudarSituacao("expirada"),
    },
    ["aprovada", "recusada", "expirada"].includes(situacao) && {
      key: "reabrir",
      icon: <SendOutlined />,
      label: "Reabrir negociação (enviada)",
      onClick: () => void mudarSituacao("enviado"),
    },
    situacao === "enviado" && {
      key: "rascunho",
      icon: <EditOutlined />,
      label: "Voltar para rascunho",
      onClick: () => void mudarSituacao("rascunho"),
    },
    { type: "divider" },
    { key: "duplicar", icon: <CopyOutlined />, label: "Duplicar proposta", onClick: () => void duplicar() },
    {
      key: "baixar",
      icon: <DownloadOutlined />,
      label: "Baixar PDF",
      onClick: () => window.open(`/api/propostas/${id}/pdf?download=1`, "_blank"),
    },
  ].filter(Boolean) as MenuProps["items"];

  if (!doc && !erro) {
    return (
      <WizardShell propostaId={id} current="documento" title="Proposta comercial" subtitle="Carregando…">
        <Flex vertical align="center" gap={12} style={{ padding: 48 }}>
          <Spin />
          <Text type="secondary">Montando a proposta a partir do orçamento…</Text>
        </Flex>
      </WizardShell>
    );
  }

  if (!doc) {
    return (
      <WizardShell propostaId={id} current="documento" title="Proposta comercial">
        <Alert type="error" showIcon message={erro || "Proposta não encontrada"} />
      </WizardShell>
    );
  }

  return (
    <WizardShell
      propostaId={id}
      current="documento"
      title="Proposta comercial"
      subtitle={`#${doc.numero} · ${doc.clienteNome || "Sem cliente"} · o PDF fica ao lado enquanto você edita`}
      full
      actions={
        <Space wrap>
          <StatusPill>{STATUS_LABEL[situacao] || situacao}</StatusPill>
          <Dropdown menu={{ items: itensMenu }} trigger={["click"]}>
            <Button>
              Situação <DownOutlined />
            </Button>
          </Dropdown>
          <Button icon={<EyeOutlined />} onClick={() => window.open(`/api/propostas/${id}/pdf`, "_blank")}>
            Abrir PDF
          </Button>
          {editavel ? (
            <Button type="primary" icon={<SaveOutlined />} loading={salvando} onClick={() => void salvar()}>
              Salvar
            </Button>
          ) : null}
        </Space>
      }
    >
      {!editavel ? (
        <Alert
          type={situacao === "aprovada" ? "success" : "warning"}
          showIcon
          message={
            situacao === "aprovada"
              ? "Proposta aprovada. Para mudar valores, duplique e envie uma nova versão."
              : `Proposta ${STATUS_LABEL[situacao]?.toLowerCase() || situacao}. Reabra a negociação ou duplique para editar.`
          }
          description={situacao === "recusada" && doc.motivoRecusa ? `Motivo: ${doc.motivoRecusa}` : undefined}
        />
      ) : null}
      {doc.sugerido ? (
        <Alert
          type="info"
          showIcon
          message="Rascunho montado com a apuração"
          description={`O item principal usa o valor final da Denara (${money(doc.valorFinal)}). Salvar grava o PDF sem recalcular a porta.`}
        />
      ) : null}
      <Alert
        type="info"
        showIcon
        message="O desconto e os itens valem para este PDF."
        description={`A apuração usada na aprovação e na ordem de produção continua em ${money(doc.valorFinal)}.`}
      />

      {ehMovel ? (
        <Segmented
          block
          className="no-print"
          value={aba}
          onChange={(valor) => setAba(valor as "editar" | "visualizar")}
          options={[
            { label: "Editar", value: "editar", icon: <EditOutlined /> },
            { label: "Visualizar PDF", value: "visualizar", icon: <EyeOutlined /> },
          ]}
        />
      ) : null}

      <div
        style={
          ehMovel
            ? undefined
            : {
                display: "grid",
                gridTemplateColumns: "minmax(380px, 0.92fr) minmax(420px, 1.08fr)",
                gap: 20,
                alignItems: "start",
              }
        }
      >
        <div style={{ display: ehMovel && aba !== "editar" ? "none" : "block", minWidth: 0 }}>
          <Form form={formulario} layout="vertical" disabled={!editavel} requiredMark="optional">
            <Flex vertical gap={16}>
              <Card size="small" title={<span><UserOutlined /> Cliente</span>}>
                <Form.Item name="modoCliente" style={{ marginBottom: 12 }}>
                  <Segmented
                    block
                    options={[
                      { label: "Cadastrado", value: "cadastro" },
                      { label: "Sem cadastro", value: "avulso" },
                    ]}
                  />
                </Form.Item>
                {modoCliente === "cadastro" ? (
                  <Form.Item name="clienteId" label="Cliente" rules={[{ required: true, message: "Escolha o cliente" }]}>
                    <Select
                      showSearch
                      optionFilterProp="label"
                      placeholder="Busque pelo nome"
                      options={clientes.map((cliente) => ({ value: cliente.id, label: cliente.nome }))}
                      onChange={(clienteId) => {
                        const cliente = clientes.find((item) => item.id === clienteId);
                        if (!cliente) return;
                        const dados = cliente.dados || {};
                        const endereco = [dados.endereco, dados.bairro, [cliente.cidade, dados.uf].filter(Boolean).join("/"), dados.cep ? `CEP ${dados.cep}` : ""]
                          .filter(Boolean)
                          .join(" - ");
                        formulario.setFieldsValue({
                          clienteNome: cliente.nome,
                          clienteDocumento: dados.cpfCnpj || "",
                          clienteEmail: cliente.email || "",
                          clienteTelefone: cliente.telefone || "",
                          clienteEndereco: endereco,
                        });
                      }}
                    />
                  </Form.Item>
                ) : (
                  <Row gutter={12}>
                    <Col xs={24} md={14}>
                      <Form.Item name="clienteNome" label="Nome" rules={[{ required: true, whitespace: true, message: "Informe o nome" }]}>
                        <Input maxLength={200} />
                      </Form.Item>
                    </Col>
                    <Col xs={24} md={10}>
                      <Form.Item name="clienteDocumento" label="CPF ou CNPJ">
                        <Input maxLength={40} />
                      </Form.Item>
                    </Col>
                  </Row>
                )}
                <Row gutter={12}>
                  <Col xs={24} md={12}>
                    <Form.Item name="clienteEmail" label="E-mail">
                      <Input maxLength={200} />
                    </Form.Item>
                  </Col>
                  <Col xs={24} md={12}>
                    <Form.Item name="clienteTelefone" label="Telefone">
                      <Input maxLength={40} />
                    </Form.Item>
                  </Col>
                </Row>
                <Form.Item name="clienteEndereco" label="Endereço" style={{ marginBottom: 0 }}>
                  <Input maxLength={400} />
                </Form.Item>
              </Card>

              <Card size="small" title={<span><FileTextOutlined /> Proposta</span>}>
                <Form.Item name="titulo" label="Título" rules={[{ required: true, min: 3, whitespace: true, message: "Mínimo de 3 letras" }]}>
                  <Input maxLength={200} />
                </Form.Item>
                <Form.Item name="introducao" label="Apresentação">
                  <Input.TextArea autoSize={{ minRows: 2, maxRows: 6 }} maxLength={3000} />
                </Form.Item>
                <Form.Item name="escopo" label="Escopo" style={{ marginBottom: 0 }}>
                  <Input.TextArea autoSize={{ minRows: 3, maxRows: 8 }} maxLength={8000} />
                </Form.Item>
              </Card>

              <Card
                size="small"
                title={<span><UnorderedListOutlined /> Itens e valores</span>}
                extra={<Text strong className="tabular">{money(totais.total)}</Text>}
              >
                <ItensDocumento desabilitado={!editavel} />
                {editavel ? (
                  <Button type="link" style={{ paddingLeft: 0, marginTop: 8 }} onClick={trazerApuracao}>
                    Trazer itens da apuração
                  </Button>
                ) : null}
                <Divider style={{ margin: "12px 0" }} />
                <Row gutter={12} id="desconto" role="group" aria-label="Desconto da proposta" tabIndex={-1}>
                  <Col xs={24} md={10}>
                    <Form.Item name="descontoTipo" label="Desconto">
                      <Select
                        allowClear
                        placeholder="Sem desconto"
                        onChange={() => formulario.setFieldValue("descontoValor", null)}
                        options={[
                          { value: "PERCENTUAL", label: "Percentual" },
                          { value: "FIXO", label: "Valor fixo" },
                        ]}
                      />
                    </Form.Item>
                  </Col>
                  <Col xs={24} md={8}>
                    <Form.Item
                      name="descontoValor"
                      label={descontoTipo === "PERCENTUAL" ? "Percentual" : "Valor fixo"}
                      rules={[
                        {
                          validator: (_, valor) => {
                            if (!descontoTipo || valor == null) return Promise.resolve();
                            if (Number(valor) < 0) {
                              return Promise.reject(new Error("O desconto não pode ser negativo."));
                            }
                            if (descontoTipo === "PERCENTUAL" && Number(valor) > 100) {
                              return Promise.reject(new Error("O desconto percentual deve ser de no máximo 100%."));
                            }
                            if (descontoTipo === "FIXO" && Number(valor) > totais.subtotal) {
                              return Promise.reject(new Error("O desconto não pode ser maior que o subtotal."));
                            }
                            return Promise.resolve();
                          },
                        },
                      ]}
                    >
                      <InputNumber
                        step={0.01}
                        precision={2}
                        inputMode="decimal"
                        disabled={!descontoTipo || !editavel}
                        style={{ width: "100%" }}
                        decimalSeparator=","
                        addonBefore={descontoTipo === "FIXO" ? "R$" : undefined}
                        addonAfter={descontoTipo === "PERCENTUAL" ? "%" : undefined}
                        placeholder={descontoTipo ? "0,00" : "Escolha o tipo"}
                      />
                    </Form.Item>
                  </Col>
                  <Col xs={24} md={6}>
                    <Text type="secondary">Total do PDF</Text>
                    <div>
                      <Text strong className="tabular" style={{ fontSize: 18 }}>
                        {money(totais.total)}
                      </Text>
                    </div>
                  </Col>
                </Row>
                <Divider className="no-print" style={{ margin: "12px 0" }} />
                <Flex className="no-print" vertical gap={4}>
                  <Text strong type={lucro !== null && lucro < 0 ? "danger" : undefined}>
                    {lucro !== null && lucro < 0 ? "Prejuízo estimado" : "Lucro estimado"}
                    {lucro !== null ? ` · ${money(Math.abs(lucro))}` : " · Indisponível"}
                  </Text>
                  <Text type="secondary">
                    {lucro !== null
                      ? "Uso interno. Total do PDF menos os custos, o imposto e a comissão da Apuração."
                      : "É necessário ter uma apuração de porta com todos os valores de custo registrados."}
                  </Text>
                </Flex>
              </Card>

              <Card size="small" title="Condições, validade e tema">
                <Form.Item name="condicoesPagamento" label="Condições de pagamento">
                  <Input.TextArea autoSize={{ minRows: 2, maxRows: 5 }} maxLength={2000} />
                </Form.Item>
                <Row gutter={12}>
                  <Col xs={24} md={14}>
                    <Form.Item name="prazoExecucao" label="Prazo">
                      <Input maxLength={200} />
                    </Form.Item>
                  </Col>
                  <Col xs={24} md={10}>
                    <Form.Item name="validadeDias" label="Validade (dias)" rules={[{ required: true, message: "Informe a validade" }]}>
                      <InputNumber min={1} max={365} style={{ width: "100%" }} />
                    </Form.Item>
                  </Col>
                </Row>
                <Form.Item name="observacoes" label="Observações">
                  <Input.TextArea autoSize={{ minRows: 2, maxRows: 5 }} maxLength={3000} />
                </Form.Item>
                <Form.Item name="corTema" label="Cor do PDF" style={{ marginBottom: 16 }}>
                  <SeletorCor disabled={!editavel} />
                </Form.Item>
                <UploadLogoDocumento
                  propostaId={id}
                  logoUrl={logoUrl}
                  disabled={!editavel}
                  onChange={(url) => {
                    setLogoUrl(url);
                    setLogoVersao((atual) => atual + 1);
                  }}
                />
              </Card>
            </Flex>
          </Form>
        </div>
        <div style={{ minWidth: 0, display: ehMovel && aba !== "visualizar" ? "none" : "block" }}>
          <div style={ehMovel ? undefined : { position: "sticky", top: 72 }}>
            <PreviaPdf
              corpo={editavel ? (corpoPrevia ?? corpo) ?? undefined : undefined}
              caminhoOficial={editavel ? undefined : `/api/propostas/${id}/pdf`}
              altura={ehMovel ? "calc(100vh - 220px)" : "calc(100vh - 156px)"}
            />
            <Text type="secondary" style={{ display: "block", marginTop: 8, fontSize: 12 }}>
              A prévia é o mesmo PDF de uma página que o cliente recebe. Enquanto edita, ela traz a marca “PRÉVIA”.
            </Text>
          </div>
        </div>
      </div>
    </WizardShell>
  );
}
