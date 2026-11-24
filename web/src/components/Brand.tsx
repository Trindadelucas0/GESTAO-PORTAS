"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

export const APP_NAME = "LH Portas Automáticas";
export const LOGO_SRC = "/logo.png";
const LOGO_ASPECT_RATIO = 1.15;

/** Cache em módulo: evita piscar o monograma a cada navegação. */
let logoStatus: "unknown" | "ok" | "missing" = "unknown";

/**
 * Logo da marca. Usa /logo.png quando o arquivo existe em public/
 * e mostra um monograma enquanto a imagem não estiver lá.
 * A imagem só entra no DOM depois de carregar, para não piscar o ícone
 * de imagem quebrada.
 */
export function BrandMark({
  size = 32,
  decorative = false,
  className,
}: {
  size?: number;
  decorative?: boolean;
  className?: string;
}) {
  const [status, setStatus] = useState(logoStatus);
  const width = Math.round(size * LOGO_ASPECT_RATIO);

  useEffect(() => {
    if (logoStatus !== "unknown") {
      setStatus(logoStatus);
      return;
    }
    const img = new window.Image();
    img.onload = () => {
      logoStatus = "ok";
      setStatus("ok");
    };
    img.onerror = () => {
      logoStatus = "missing";
      setStatus("missing");
    };
    img.src = LOGO_SRC;
  }, []);

  if (status !== "ok") {
    return (
      <span
        aria-hidden={decorative || undefined}
        className={className}
        style={{
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          width: size,
          height: size,
          borderRadius: 6,
          background: "linear-gradient(135deg, var(--brand-red) 0%, var(--brand-graphite) 100%)",
          color: "#fff",
          fontSize: size * 0.4,
          fontWeight: 700,
          letterSpacing: "-0.02em",
          flexShrink: 0,
        }}
      >
        GP
      </span>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={LOGO_SRC}
      alt={decorative ? "" : APP_NAME}
      aria-hidden={decorative || undefined}
      className={className}
      width={width}
      height={size}
      onError={() => {
        logoStatus = "missing";
        setStatus("missing");
      }}
      style={{ width, height: size, objectFit: "contain", flexShrink: 0 }}
    />
  );
}

export function Brand({
  size = 32,
  href = "/dashboard",
  color,
  showName = true,
}: {
  size?: number;
  href?: string | null;
  color?: string;
  showName?: boolean;
}) {
  const content = (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 10, minWidth: 0 }}>
      <BrandMark size={size} />
      {showName ? (
        <span
          style={{
            fontFamily: 'var(--font-barlow-condensed), "Barlow Condensed", sans-serif',
            fontSize: Math.max(14, size * 0.48),
            fontWeight: 700,
            letterSpacing: "-0.01em",
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
            color,
          }}
        >
          {APP_NAME}
        </span>
      ) : null}
    </span>
  );

  return href ? <Link href={href}>{content}</Link> : content;
}
