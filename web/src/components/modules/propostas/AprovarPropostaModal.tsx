"use client";

import { useEffect, useState, useTransition } from "react";
import { Checkbox, Modal } from "antd";
import dayjs from "dayjs";
import { PlanoPagamentoEditor } from "@/components/modules/financeiro/PlanoPagamentoEditor";
import type { PlanoPagamentoParte } from "@/lib/planoPagamento";
import { money } from "@/lib/utils";
import { useFeedback } from "@/lib/feedback";

export type PropostaParaAprovar = {
  id: string;
  numero: number;
  clienteNome: string;
  valorFinal: number;
};

export type AprovarPropostaAction = (
  id: string,
  gerarOf: boolean,
  planoJson: string
) => Promise<{ ok: boolean; ofId?: string | null; error?: string }>;

export function AprovarPropostaModal({
  target,
  onClose,
  onApproved,
  aprovar,
}: {
  target: PropostaParaAprovar | null;
  onClose: () => void;
  onApproved: (ofId: string | null) => void;
  aprovar: AprovarPropostaAction;
}) {
  const feedback = useFeedback();
  const [gerarOf, setGerarOf] = useState(true);
  const [plano, setPlano] = useState<PlanoPagamentoParte[]>(planoInicialAprovacao);
  const [pending, start] = useTransition();

  useEffect(() => {
    if (target) {
      setGerarOf(true);
      setPlano(planoInicialAprovacao());
    }
  }, [target?.id]);

  function fechar() {
    if (!pending) onClose();
  }

  function confirmar() {
    if (!target) return;
    start(async () => {
      const res = await aprovar(target.id, gerarOf, JSON.stringify(plano));
      if (!res.ok) {
        feedback.error(res.error || "Falha ao aprovar");
        return;
      }
      feedback.success(res.ofId ? "Aprovada — indo para produção" : "Aprovada");
      onClose();
      onApproved(res.ofId ?? null);
    });
  }

  return (
    <Modal
      width={900}
      open={Boolean(target)}
      onCancel={fechar}
      title={`Aprovar proposta #${target?.numero ?? ""}?`}
      okText={gerarOf ? "Aprovar + OF" : "Aprovar"}
      cancelText="Cancelar"
      confirmLoading={pending}
      onOk={confirmar}
    >
      <p>
        Cliente {target?.clienteNome || "—"}. Venda {money(target?.valorFinal || 0)}. Isso cria venda e conta a receber.
      </p>
      <Checkbox checked={gerarOf} onChange={(e) => setGerarOf(e.target.checked)}>
        Abrir ordem de produção (OF)
      </Checkbox>
      <div style={{ marginTop: 16 }}>
        <PlanoPagamentoEditor value={plano} onChange={setPlano} total={target?.valorFinal || 0} formaPadrao="Pix" />
      </div>
    </Modal>
  );
}

export function planoInicialAprovacao(): PlanoPagamentoParte[] {
  return [{
    modo: "percentual",
    valor: 100,
    formaPagamento: "Pix",
    parcelas: 1,
    primeiroVencimento: dayjs().add(30, "day").format("YYYY-MM-DD"),
  }];
}
