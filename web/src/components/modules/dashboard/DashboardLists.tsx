"use client";

import Link from "next/link";
import { Button, Card, Col, Row, Space, Typography } from "antd";
import { SimpleList } from "@/components/ui/SimpleList";
import { StatusPill } from "@/components/ModuleFrame";
import { money } from "@/lib/utils";
import { formatDateBr } from "@/lib/financeiro";

const { Text } = Typography;

export type PropostaResumo = {
  id: string;
  numero: number;
  clienteNome: string | null;
  tipo: string;
  status: string;
  valorFinal: number;
};

export type OfResumo = {
  id: string;
  numero: number;
  clienteNome: string;
  status: string;
};

export type AlertaVencido = {
  id: string;
  descricao: string;
  tipo: string;
  valor: number;
  vencimento: Date | string | null;
};

export type AlertaEstoque = {
  id: string;
  nome: string;
  quantidade: number;
  minimo: number;
  unidade: string;
};

export function DashboardLists({
  propostas,
  ofs,
  vencidos,
  estoque,
}: {
  propostas: PropostaResumo[];
  ofs: OfResumo[];
  vencidos: AlertaVencido[];
  estoque: AlertaEstoque[];
}) {
  return (
    <Row gutter={[16, 16]} align="top">
      <Col xs={24} lg={8}>
        <Card
          title="Propostas recentes"
          extra={
            <Link href="/propostas">
              <Button size="small">Ver todas</Button>
            </Link>
          }
          style={{ height: "100%" }}
        >
          <SimpleList
            items={propostas}
            empty={"Nenhuma proposta ainda."}
            renderItem={(p) => (
              <>
                <Link href={`/propostas/${p.id}/apuracao`} style={{ flex: 1, minWidth: 0 }}>
                  <Text strong style={{ display: "block" }}>
                    #{p.numero} · {p.clienteNome || "Sem cliente"}
                  </Text>
                  <Text type="secondary" style={{ fontSize: 12 }}>
                    {p.tipo}
                  </Text>
                </Link>
                <Space>
                  <StatusPill>{p.status}</StatusPill>
                  <Text strong className="tabular">
                    {money(p.valorFinal)}
                  </Text>
                </Space>
              </>
            )}
          />
        </Card>
      </Col>

      <Col xs={24} lg={8}>
        <Card
          title="Produção"
          extra={
            <Link href="/producao">
              <Button size="small">Kanban</Button>
            </Link>
          }
          style={{ height: "100%" }}
        >
          <SimpleList
            items={ofs}
            empty={"Nenhuma OF. Aprove em Gestão."}
            renderItem={(o) => (
              <>
                <Link href="/producao">
                  <Text strong>
                    OF #{o.numero} · {o.clienteNome}
                  </Text>
                </Link>
                <StatusPill>{o.status}</StatusPill>
              </>
            )}
          />
        </Card>
      </Col>

      <Col xs={24} lg={8}>
        <Card title="Alertas" style={{ height: "100%" }}>
          <Text type="secondary" style={{ fontSize: 12, textTransform: "uppercase" }}>
            Títulos vencidos
          </Text>
          <SimpleList
            size="small"
            items={vencidos}
            empty={"Nenhum vencido."}
            renderItem={(a) => (
              <>
                <Link
                  href={
                    a.tipo === "receber"
                      ? "/financeiro/receber?status=vencido"
                      : "/financeiro/pagar?status=vencido"
                  }
                  style={{ flex: 1, minWidth: 0 }}
                >
                  <Text style={{ display: "block" }}>{a.descricao}</Text>
                  <Text type="secondary" style={{ fontSize: 11 }}>
                    {a.tipo} · venc. {formatDateBr(a.vencimento ? new Date(a.vencimento) : null)}
                  </Text>
                </Link>
                <Text strong type="danger" className="tabular">
                  {money(a.valor)}
                </Text>
              </>
            )}
          />

          <Text
            type="secondary"
            style={{ fontSize: 12, textTransform: "uppercase", display: "block", marginTop: 16 }}
          >
            Estoque baixo
          </Text>
          <SimpleList
            size="small"
            items={estoque}
            empty={"Nenhum item crítico."}
            renderItem={(i) => (
              <>
                <Link href="/estoque" style={{ flex: 1, minWidth: 0 }}>
                  <Text>{i.nome}</Text>
                </Link>
                <Text className="tabular">
                  {i.quantidade}/{i.minimo} {i.unidade}
                </Text>
              </>
            )}
          />
        </Card>
      </Col>
    </Row>
  );
}
