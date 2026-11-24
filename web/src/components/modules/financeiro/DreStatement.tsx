"use client";

import { Alert, Button, Card, Space, Tag, Typography } from "antd";
import type { DreGrupo, DreResumo } from "@/lib/dre";
import { money } from "@/lib/utils";

const { Text } = Typography;

function valorDre(valor: number, negativo = false) {
  const absoluto = money(Math.abs(valor));
  return negativo || valor < 0 ? `(${absoluto})` : absoluto;
}

function Linha({
  descricao,
  valor,
  tipo = "conta",
  nivel = 0,
  negativo = false,
}: {
  descricao: string;
  valor: number;
  tipo?: "grupo" | "conta" | "subtotal" | "resultado";
  nivel?: number;
  negativo?: boolean;
}) {
  return (
    <tr className={`dre-row dre-row--${tipo}`}>
      <td style={{ paddingInlineStart: 16 + nivel * 18 }}>{descricao}</td>
      <td className="dre-value tabular">{valorDre(valor, negativo)}</td>
    </tr>
  );
}

function Grupo({
  dre,
  grupo,
  prefixo,
  negativo = false,
  nivel = 0,
}: {
  dre: DreResumo;
  grupo: DreGrupo;
  prefixo?: string;
  negativo?: boolean;
  nivel?: number;
}) {
  const resumo = dre.grupos[grupo];
  return (
    <>
      <Linha descricao={`${prefixo || ""}${resumo.label}`} valor={resumo.total} tipo="grupo" nivel={nivel} negativo={negativo} />
      {resumo.contas.map((conta) => (
        <Linha key={`${grupo}-${conta.nome}`} descricao={conta.nome} valor={conta.valor} nivel={nivel + 1} negativo={negativo} />
      ))}
    </>
  );
}

export function DreStatement({ dre, periodo }: { dre: DreResumo; periodo: string }) {
  const incompleta = dre.totalNaoClassificado > 0;

  return (
    <>
      {incompleta ? (
        <Alert
          type="warning"
          showIcon
          style={{ marginBottom: 16 }}
          message={`DRE incompleta: ${money(dre.totalNaoClassificado)} ainda precisa de classificação`}
          description={`Revise: ${dre.naoClassificados.map((item) => item.nome).join(", ")}. Os movimentos continuam na conferência abaixo, mas não alteram o lucro até receberem um grupo.`}
          action={<Button href="/financeiro/contas">Classificar plano de contas</Button>}
        />
      ) : null}

      <Card
        className="dre-card"
        title={`DRE gerencial — ${periodo}`}
        extra={
          <Space wrap>
            <Tag color="blue">Regime de caixa</Tag>
            {incompleta ? <Tag color="orange">Resultado incompleto</Tag> : <Tag color="green">Classificação completa</Tag>}
          </Space>
        }
        style={{ marginBottom: 20 }}
        styles={{ body: { padding: 0 } }}
      >
        <div className="dre-table-wrap">
          <table className="dre-table">
            <thead>
              <tr>
                <th scope="col">Descrição</th>
                <th scope="col">Realizado no mês</th>
              </tr>
            </thead>
            <tbody>
              <Grupo dre={dre} grupo="receita_bruta" />
              <Grupo dre={dre} grupo="deducoes_receita" prefixo="(-) " negativo />
              <Linha descricao="= Receita líquida" valor={dre.receitaLiquida} tipo="subtotal" />
              <Grupo dre={dre} grupo="cmv" prefixo="(-) " negativo />
              <Linha descricao="= Lucro bruto" valor={dre.lucroBruto} tipo="subtotal" />
              <Linha descricao="(-) Despesas operacionais" valor={dre.despesasOperacionais} tipo="grupo" negativo />
              <Grupo dre={dre} grupo="despesas_financeiras" negativo nivel={1} />
              <Grupo dre={dre} grupo="despesas_pessoal" negativo nivel={1} />
              <Grupo dre={dre} grupo="despesas_vendas" negativo nivel={1} />
              <Grupo dre={dre} grupo="despesas_administrativas" negativo nivel={1} />
              <Grupo dre={dre} grupo="outras_receitas_operacionais" prefixo="(+) " />
              <Linha descricao="= Lucro ou prejuízo operacional" valor={dre.resultadoOperacional} tipo="subtotal" />
              <Linha descricao="= Resultado antes do IR e CSLL" valor={dre.resultadoAntesIrCsll} tipo="subtotal" />
              <Grupo dre={dre} grupo="ir_csll" prefixo="(-) " negativo />
              <Linha descricao="= Lucro ou prejuízo líquido do exercício" valor={dre.resultadoLiquido} tipo="resultado" />
            </tbody>
          </table>
        </div>
        {dre.totalForaDre > 0 ? (
          <div className="dre-footnote">
            <Text type="secondary">
              {money(dre.totalForaDre)} em movimentações de caixa classificadas como Fora da DRE não alteraram o lucro ou prejuízo.
            </Text>
          </div>
        ) : null}
      </Card>
    </>
  );
}
