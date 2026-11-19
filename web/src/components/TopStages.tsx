"use client";

import { useRouter } from "next/navigation";
import { Steps } from "antd";

export type WizardStage = "tipo" | "medidas" | "acabamento" | "apuracao" | "documento" | "ficha";

const STAGES: {
  key: WizardStage;
  label: string;
  href: (id: string) => string;
}[] = [
  { key: "tipo", label: "Tipo", href: () => "/propostas/nova" },
  { key: "medidas", label: "Medidas", href: (id) => `/propostas/${id}/medidas` },
  { key: "acabamento", label: "Acabamento", href: (id) => `/propostas/${id}/acabamento` },
  { key: "apuracao", label: "Apuração", href: (id) => `/propostas/${id}/apuracao` },
  { key: "documento", label: "Proposta", href: (id) => `/propostas/${id}/documento` },
  { key: "ficha", label: "Ficha", href: (id) => `/propostas/${id}/ficha` },
];

export function TopStages({
  propostaId,
  current,
}: {
  propostaId: string;
  current: WizardStage;
}) {
  const router = useRouter();
  const curIdx = STAGES.findIndex((s) => s.key === current);

  function podeAbrir(indice: number) {
    const alvo = STAGES[indice];
    if (!alvo) return false;
    if (alvo.key === "tipo" && propostaId !== "nova") return false;
    if (indice < curIdx) return true;
    if (alvo.key === "documento" && propostaId && propostaId !== "nova") return true;
    if (current === "documento" && alvo.key === "ficha") return true;
    return false;
  }

  return (
    <Steps
      size="small"
      current={curIdx < 0 ? 0 : curIdx}
      style={{ marginBottom: 24 }}
      onChange={(idx) => {
        const target = STAGES[idx];
        if (!podeAbrir(idx)) return;
        router.push(target.href(propostaId));
      }}
      items={STAGES.map((s, i) => ({
        title: s.label,
        disabled: !podeAbrir(i),
      }))}
    />
  );
}
