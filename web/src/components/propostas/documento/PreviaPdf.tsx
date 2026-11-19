"use client";

import { useEffect, useRef, useState } from "react";
import { Alert, Flex, Spin, Typography } from "antd";
import { FilePdfOutlined } from "@ant-design/icons";

const { Text } = Typography;

export function PreviaPdf({
  corpo,
  caminhoOficial,
  altura,
}: {
  corpo?: unknown;
  caminhoOficial?: string;
  altura: number | string;
}) {
  const [endereco, setEndereco] = useState<string | null>(null);
  const [gerando, setGerando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const controlador = useRef<AbortController | null>(null);
  const chave = caminhoOficial ?? JSON.stringify(corpo ?? null);

  useEffect(() => {
    if (!caminhoOficial && (corpo == null || chave === "null")) {
      setGerando(false);
      return;
    }
    controlador.current?.abort();
    const atual = new AbortController();
    controlador.current = atual;
    setGerando(true);

    const requisicao = caminhoOficial
      ? fetch(caminhoOficial, { signal: atual.signal, cache: "no-store" })
      : fetch("/api/propostas/documento/previa", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: chave,
          signal: atual.signal,
        });

    requisicao
      .then(async (resposta) => {
        if (!resposta.ok || !resposta.headers.get("content-type")?.includes("application/pdf")) {
          const conteudo = await resposta.json().catch(() => null);
          throw new Error(conteudo?.error ?? "Não foi possível gerar a prévia.");
        }
        const arquivo = await resposta.blob();
        const novo = URL.createObjectURL(arquivo);
        setEndereco((anterior) => {
          if (anterior) window.setTimeout(() => URL.revokeObjectURL(anterior), 2000);
          return novo;
        });
        setErro(null);
      })
      .catch((falha: unknown) => {
        if ((falha as { name?: string })?.name === "AbortError") return;
        setErro(falha instanceof Error ? falha.message : "Não foi possível gerar a prévia.");
      })
      .finally(() => {
        if (controlador.current === atual) setGerando(false);
      });

    return () => atual.abort();
  }, [chave, caminhoOficial]);

  useEffect(
    () => () => {
      setEndereco((anterior) => {
        if (anterior) URL.revokeObjectURL(anterior);
        return null;
      });
    },
    [],
  );

  return (
    <div
      style={{
        position: "relative",
        height: altura,
        borderRadius: 12,
        overflow: "hidden",
        border: "1px solid var(--border, #e5e7eb)",
        background: "#525659",
      }}
    >
      {endereco ? (
        <iframe
          title="Pré-visualização da proposta em PDF"
          src={`${endereco}#toolbar=0&navpanes=0&view=FitH`}
          style={{ width: "100%", height: "100%", border: "none", display: "block" }}
        />
      ) : (
        <Flex vertical align="center" justify="center" gap={10} style={{ height: "100%", color: "#d1d5db" }}>
          <FilePdfOutlined style={{ fontSize: 36 }} />
          <Text style={{ color: "#d1d5db" }}>{erro ? "Prévia indisponível" : "Gerando a pré-visualização…"}</Text>
        </Flex>
      )}
      {gerando && endereco ? (
        <Flex
          align="center"
          gap={8}
          style={{
            position: "absolute",
            top: 10,
            right: 12,
            padding: "4px 10px",
            borderRadius: 14,
            background: "rgba(17,24,39,.78)",
            color: "#fff",
            fontSize: 12,
          }}
        >
          <Spin size="small" /> Atualizando
        </Flex>
      ) : null}
      {erro ? (
        <Alert type="warning" showIcon message={erro} style={{ position: "absolute", left: 12, right: 12, bottom: 12 }} />
      ) : null}
    </div>
  );
}
