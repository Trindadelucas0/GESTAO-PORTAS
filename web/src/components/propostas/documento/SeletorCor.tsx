"use client";

import { ColorPicker, Flex, Tooltip, Typography } from "antd";
import { CheckOutlined } from "@ant-design/icons";

const { Text } = Typography;

const PALETAS = [
  { nome: "Vermelho da marca", cor: "#C62828" },
  { nome: "Grafite", cor: "#262626" },
  { nome: "Vinho", cor: "#7F1D1D" },
  { nome: "Âmbar", cor: "#B45309" },
  { nome: "Verde", cor: "#15803D" },
  { nome: "Azul", cor: "#1D4ED8" },
  { nome: "Petróleo", cor: "#0F766E" },
];

export function SeletorCor({
  value = "#C62828",
  onChange,
  disabled,
}: {
  value?: string;
  onChange?: (cor: string) => void;
  disabled?: boolean;
}) {
  const personalizada = !PALETAS.some((paleta) => paleta.cor.toLowerCase() === value.toLowerCase());

  return (
    <Flex gap={10} wrap="wrap" align="center">
      {PALETAS.map((paleta) => {
        const ativa = paleta.cor.toLowerCase() === value.toLowerCase();
        return (
          <Tooltip key={paleta.cor} title={paleta.nome}>
            <button
              type="button"
              aria-label={`Cor ${paleta.nome}`}
              aria-pressed={ativa}
              disabled={disabled}
              onClick={() => onChange?.(paleta.cor)}
              style={{
                width: 32,
                height: 32,
                borderRadius: "50%",
                background: paleta.cor,
                border: "none",
                cursor: disabled ? "not-allowed" : "pointer",
                display: "grid",
                placeItems: "center",
                color: "#fff",
                boxShadow: ativa ? `0 0 0 2px #fff, 0 0 0 4px ${paleta.cor}` : "0 1px 2px rgba(0,0,0,.18)",
              }}
            >
              {ativa ? <CheckOutlined style={{ fontSize: 14 }} /> : null}
            </button>
          </Tooltip>
        );
      })}
      <ColorPicker
        value={value}
        disabled={disabled}
        disabledAlpha
        onChangeComplete={(cor) => onChange?.(cor.toHexString())}
      >
        <Flex
          align="center"
          gap={6}
          style={{
            cursor: disabled ? "not-allowed" : "pointer",
            padding: "4px 10px",
            borderRadius: 16,
            border: "1px dashed var(--border, #d9d9d9)",
          }}
        >
          <span
            style={{
              width: 14,
              height: 14,
              borderRadius: "50%",
              background: personalizada ? value : "conic-gradient(red, yellow, lime, aqua, blue, magenta, red)",
            }}
          />
          <Text style={{ fontSize: 12 }}>{personalizada ? value.toUpperCase() : "Outra cor"}</Text>
        </Flex>
      </ColorPicker>
    </Flex>
  );
}
