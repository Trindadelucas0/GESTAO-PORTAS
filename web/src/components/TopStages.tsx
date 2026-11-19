"use client";

import { useRouter } from "next/navigation";
import { Steps } from "antd";

export type WizardStage = "tipo" | "medidas" | "acabamento" | "apuracao" | "ficha";

const STAGES: {
  key: WizardStage;
  label: string;
  href: (id: string) => string;
}[] = [
  { key: "tipo", label: "Tipo", href: () => "/propostas/nova" },
  { key: "medidas", label: "Medidas", href: (id) => `/propostas/${id}/medidas` },
  { key: "acabamento", label: "Acabamento", href: (id) => `/propostas/${id}/acabamento` },
  { key: "apuracao", label: "Apuração", href: (id) => `/propostas/${id}/apuracao` },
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

  return (
    <Steps
      size="small"
      current={curIdx < 0 ? 0 : curIdx}
      style={{ marginBottom: 24 }}
      onChange={(idx) => {
        const target = STAGES[idx];
        // Só volta para etapas já concluídas, e nunca para "tipo" de uma proposta existente.
        if (idx >= curIdx) return;
        if (target.key === "tipo" && propostaId !== "nova") return;
        router.push(target.href(propostaId));
      }}
      items={STAGES.map((s, i) => ({
        title: s.label,
        disabled: i >= curIdx || (s.key === "tipo" && propostaId !== "nova"),
      }))}
    />
  );
}
