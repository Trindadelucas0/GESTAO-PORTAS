"use client";

import { useState } from "react";
import { Button, Flex, Popconfirm, Typography, Upload } from "antd";
import { DeleteOutlined, PictureOutlined, UploadOutlined } from "@ant-design/icons";
import { useFeedback } from "@/lib/feedback";

const { Text } = Typography;

export function UploadLogoDocumento({
  propostaId,
  logoUrl,
  disabled,
  onChange,
}: {
  propostaId: string;
  logoUrl: string;
  disabled?: boolean;
  onChange: (url: string) => void;
}) {
  const feedback = useFeedback();
  const [enviando, setEnviando] = useState(false);

  async function enviar(arquivo: File) {
    setEnviando(true);
    try {
      const form = new FormData();
      form.set("file", arquivo);
      const resposta = await fetch(`/api/propostas/${propostaId}/logo`, { method: "POST", body: form });
      const dados = await resposta.json();
      if (!resposta.ok) throw new Error(dados.error || "Falha no upload");
      onChange(String(dados.url || ""));
      feedback.success("Logo atualizado. Ele entra na próxima prévia.");
    } catch (erro) {
      feedback.error(erro instanceof Error ? erro.message : "Falha no upload");
    } finally {
      setEnviando(false);
    }
  }

  async function remover() {
    const resposta = await fetch(`/api/propostas/${propostaId}/logo`, { method: "DELETE" });
    const dados = await resposta.json().catch(() => ({}));
    if (!resposta.ok) {
      feedback.error(dados.error || "Não foi possível remover o logo.");
      return;
    }
    onChange("");
    feedback.success("Logo da proposta removido. O PDF volta a usar o logo da oficina, se houver.");
  }

  return (
    <Flex gap={16} align="center" wrap="wrap">
      <div
        style={{
          width: 84,
          height: 84,
          borderRadius: 8,
          border: "1px dashed var(--border, #d9d9d9)",
          display: "grid",
          placeItems: "center",
          overflow: "hidden",
          background: logoUrl ? "#fff" : "transparent",
        }}
      >
        {logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={logoUrl} alt="Logo da proposta" style={{ maxWidth: 72, maxHeight: 72, objectFit: "contain" }} />
        ) : (
          <PictureOutlined style={{ fontSize: 26, color: "#9ca3af" }} />
        )}
      </div>
      <Flex vertical gap={8}>
        <Text type="secondary" style={{ fontSize: 12, maxWidth: 360 }}>
          Logo desta proposta no PDF. PNG ou JPG de até 3 MB. Se ficar vazio, usa o logo da oficina.
        </Text>
        <Flex gap={8}>
          <Upload
            accept="image/png,image/jpeg"
            showUploadList={false}
            disabled={disabled || enviando}
            beforeUpload={(arquivo) => {
              void enviar(arquivo);
              return false;
            }}
          >
            <Button icon={<UploadOutlined />} loading={enviando} disabled={disabled}>
              {logoUrl ? "Trocar logo" : "Enviar logo"}
            </Button>
          </Upload>
          {logoUrl ? (
            <Popconfirm title="Remover o logo desta proposta?" okText="Remover" cancelText="Voltar" onConfirm={() => void remover()}>
              <Button icon={<DeleteOutlined />} danger disabled={disabled}>
                Remover
              </Button>
            </Popconfirm>
          ) : null}
        </Flex>
      </Flex>
    </Flex>
  );
}
