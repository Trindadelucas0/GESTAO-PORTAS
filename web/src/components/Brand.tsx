"use client";

import { createContext, useContext, useEffect, useState } from "react";
import Link from "next/link";
import {
  DEFAULT_COMPANY_NAME,
  PRODUCT_LOGO_SRC,
  PRODUCT_NAME,
} from "@/lib/branding";

/** Compatibilidade com pontos antigos: a aplicação é o produto Gestão Portas. */
export const APP_NAME = PRODUCT_NAME;
export const LOGO_SRC = PRODUCT_LOGO_SRC;

type LogoStatus = "unknown" | "ok" | "missing";
const logoStatus = new Map<string, LogoStatus>();

export type CompanyIdentity = {
  name: string;
  logoUrl: string | null;
};

const CompanyIdentityContext = createContext<CompanyIdentity>({
  name: DEFAULT_COMPANY_NAME,
  logoUrl: null,
});

export function CompanyIdentityProvider({
  children,
  value,
}: {
  children: React.ReactNode;
  value: CompanyIdentity;
}) {
  return <CompanyIdentityContext.Provider value={value}>{children}</CompanyIdentityContext.Provider>;
}

export function useCompanyIdentity() {
  return useContext(CompanyIdentityContext);
}

function iniciais(nome: string) {
  return nome
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((parte) => parte[0] ?? "")
    .join("")
    .toUpperCase() || "GP";
}

function Mark({
  name,
  src,
  size,
  wide,
  decorative,
  className,
}: {
  name: string;
  src?: string | null;
  size: number;
  wide?: boolean;
  decorative?: boolean;
  className?: string;
}) {
  const source = src?.trim() || "";
  const [status, setStatus] = useState<LogoStatus>(() => (source ? logoStatus.get(source) || "unknown" : "missing"));
  const width = Math.round(size * (wide ? 1.6 : 1));

  useEffect(() => {
    if (!source) {
      setStatus("missing");
      return;
    }
    const cached = logoStatus.get(source);
    if (cached && cached !== "unknown") {
      setStatus(cached);
      return;
    }
    setStatus("unknown");
    const img = new window.Image();
    img.onload = () => {
      logoStatus.set(source, "ok");
      setStatus("ok");
    };
    img.onerror = () => {
      logoStatus.set(source, "missing");
      setStatus("missing");
    };
    img.src = source;
  }, [source]);

  if (status !== "ok") {
    return (
      <span
        aria-hidden={decorative || undefined}
        aria-label={decorative ? undefined : name}
        className={className}
        style={{
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          width,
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
        {iniciais(name)}
      </span>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={source}
      alt={decorative ? "" : name}
      aria-hidden={decorative || undefined}
      className={className}
      width={width}
      height={size}
      onError={() => {
        logoStatus.set(source, "missing");
        setStatus("missing");
      }}
      style={{ width, height: size, objectFit: "contain", flexShrink: 0 }}
    />
  );
}

export function ProductMark({
  size = 32,
  decorative = false,
  className,
}: {
  size?: number;
  decorative?: boolean;
  className?: string;
}) {
  return <Mark name={PRODUCT_NAME} src={PRODUCT_LOGO_SRC} size={size} decorative={decorative} className={className} />;
}

export function CompanyMark({
  name = DEFAULT_COMPANY_NAME,
  logoUrl = null,
  size = 32,
  decorative = false,
  className,
}: {
  name?: string;
  logoUrl?: string | null;
  size?: number;
  decorative?: boolean;
  className?: string;
}) {
  return <Mark name={name} src={logoUrl} size={size} wide decorative={decorative} className={className} />;
}

function BrandLabel({
  name,
  mark,
  size = 32,
  href = "/dashboard",
  color,
  showName = true,
}: {
  name: string;
  mark: React.ReactNode;
  size?: number;
  href?: string | null;
  color?: string;
  showName?: boolean;
}) {
  const content = (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 10, minWidth: 0 }}>
      {mark}
      {showName ? (
        <span
          style={{
            fontFamily: 'var(--font-barlow-condensed), "Barlow Condensed", sans-serif',
            fontSize: Math.max(14, size * 0.52),
            fontWeight: 700,
            letterSpacing: "-0.01em",
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
            color,
          }}
        >
          {name}
        </span>
      ) : null}
    </span>
  );

  return href ? <Link href={href}>{content}</Link> : content;
}

export function ProductBrand(props: Omit<React.ComponentProps<typeof BrandLabel>, "name" | "mark">) {
  const size = props.size ?? 32;
  return <BrandLabel {...props} name={PRODUCT_NAME} mark={<ProductMark size={size} />} />;
}

export function CompanyBrand({
  name = DEFAULT_COMPANY_NAME,
  logoUrl = null,
  ...props
}: Omit<React.ComponentProps<typeof BrandLabel>, "name" | "mark"> & {
  name?: string;
  logoUrl?: string | null;
}) {
  const size = props.size ?? 32;
  return <BrandLabel {...props} name={name} mark={<CompanyMark name={name} logoUrl={logoUrl} size={size} />} />;
}

/** Aliases externos continuam apontando para o produto, nunca para uma empresa cliente. */
export const BrandMark = ProductMark;
export const Brand = ProductBrand;
