"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button, Form, Input, InputNumber, Select, Switch, Tag, Typography } from "antd";
import { EditOutlined, PlusOutlined } from "@ant-design/icons";
import {
  ModuleFrame,
  FormCard,
  KpiStrip,
  DataTable,
  type Column,
} from "@/components/ModuleFrame";
import { CrudDialog } from "@/components/patterns/CrudDialog";
import { useFeedback } from "@/lib/feedback";
import { TIPOS_CONTA_CAIXA } from "@/lib/financeiro";
import { money } from "@/lib/utils";
import { tipoPlanoContaLabel } from "@/lib/planoContas";
import { DRE_GRUPOS, dreGrupoLabel } from "@/lib/dre";
import { FinanceiroNav } from "@/components/modules/financeiro/FinanceiroDashboard";

const { Text } = Typography;

type Saldo = { id: string; nome: string; tipo: string; saldoInicial: number; saldo: number };
type Cat = { id: string; nome: string; tipo: string; descricaoUso: string; impactaResultado: boolean; grupoDre: string | null; ativo: boolean };

type ContaForm = { nome: string; tipo: string; saldoInicial: number };
type CategoriaForm = { nome: string; tipo: string; descricaoUso: string; impactaResultado: boolean; grupoDre?: string; ativo: boolean };

export function ContasClient({
  saldos,
  categorias,
  total,
  criarConta,
  criarCategoria,
  editarCategoria,
}: {
  saldos: Saldo[];
  categorias: Cat[];
  total: number;
  criarConta: (formData: FormData) => Promise<void>;
  criarCategoria: (formData: FormData) => Promise<{ ok: boolean; error?: string }>;
  editarCategoria: (formData: FormData) => Promise<{ ok: boolean; error?: string }>;
}) {
  const router = useRouter();
  const feedback = useFeedback();
  const [formConta] = Form.useForm<ContaForm>();
  const [formCat] = Form.useForm<CategoriaForm>();
  const tipoCategoria = Form.useWatch("tipo", formCat);
  const [openConta, setOpenConta] = useState(false);
  const [openCat, setOpenCat] = useState(false);
  const [categoriaEditando, setCategoriaEditando] = useState<Cat | null>(null);
  const [pending, start] = useTransition();
  const tipoLabel = Object.fromEntries(TIPOS_CONTA_CAIXA.map((t) => [t.value, t.label]));

  const columns: Column<Saldo>[] = [
    {
      title: "Conta",
      dataIndex: "nome",
      render: (v: string) => <Text strong>{v}</Text>,
    },
    {
      title: "Tipo",
      dataIndex: "tipo",
      width: 160,
      render: (t: string) => <Text type="secondary">{tipoLabel[t] || t}</Text>,
    },
    {
      title: "Saldo inicial",
      dataIndex: "saldoInicial",
      align: "right",
      width: 150,
      render: (v: number) => <span className="tabular">{money(v)}</span>,
    },
    {
      title: "Saldo atual",
      dataIndex: "saldo",
      align: "right",
      width: 160,
      render: (v: number) => (
        <Text strong className="tabular" type={v < 0 ? "danger" : undefined}>
          {money(v)}
        </Text>
      ),
    },
  ];

  const categoriaColumns: Column<Cat>[] = [
    {
      title: "Plano de contas",
      dataIndex: "nome",
      width: 230,
      render: (nome: string, row) => (
        <div>
          <Text strong style={{ display: "block" }}>{nome}</Text>
          {!row.impactaResultado ? <Tag color="blue" style={{ marginTop: 4 }}>Não altera o resultado</Tag> : null}
        </div>
      ),
    },
    {
      title: "Movimento",
      dataIndex: "tipo",
      width: 140,
      render: (tipo: string) => <Text>{tipoPlanoContaLabel(tipo)}</Text>,
    },
    {
      title: "Grupo na DRE",
      dataIndex: "grupoDre",
      width: 210,
      render: (grupoDre: string | null) => (
        <Tag color={grupoDre ? (grupoDre === "fora_dre" ? "blue" : "default") : "orange"}>
          {dreGrupoLabel(grupoDre)}
        </Tag>
      ),
    },
    {
      title: "Quando usar",
      dataIndex: "descricaoUso",
      render: (descricao: string) => <Text type="secondary">{descricao || "Explicação não informada."}</Text>,
    },
    {
      title: "Situação",
      dataIndex: "ativo",
      width: 100,
      render: (ativo: boolean) => <Tag color={ativo ? "green" : "default"}>{ativo ? "Ativa" : "Inativa"}</Tag>,
    },
    {
      title: "Ações",
      dataIndex: "id",
      width: 90,
      render: (_id: string, row) => (
        <Button
          type="link"
          size="small"
          icon={<EditOutlined />}
          onClick={() => {
            setCategoriaEditando(row);
            formCat.setFieldsValue({ ...row, grupoDre: row.grupoDre || undefined });
            setOpenCat(true);
          }}
        >
          Editar
        </Button>
      ),
    },
  ];

  return (
    <ModuleFrame
      title="Contas bancárias e plano de contas"
      subtitle="Onde o dinheiro fica e como cada entrada ou saída deve ser classificada."
      actions={
        <>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => setOpenConta(true)}>
            Nova conta
          </Button>
          <Button icon={<PlusOutlined />} onClick={() => { setCategoriaEditando(null); formCat.resetFields(); setOpenCat(true); }}>
            Nova conta do plano
          </Button>
        </>
      }
    >
      <FinanceiroNav active="contas" />

      <KpiStrip
        items={[
          { label: "Saldo total", value: money(total), hint: `${saldos.length} contas ativas` },
          ...saldos.slice(0, 3).map((c) => ({
            label: c.nome,
            value: money(c.saldo),
            hint: tipoLabel[c.tipo] || c.tipo,
          })),
        ]}
      />

      <FormCard title="Quanto tenho em cada lugar">
        <DataTable<Saldo>
          rows={saldos}
          columns={columns}
          scrollX={600}
          empty="Nenhuma conta. Clique em Nova conta."
        />
      </FormCard>

      <FormCard title="Plano de contas" extra={<Text type="secondary">{categorias.filter((c) => c.ativo).length} contas ativas</Text>}>
        <DataTable<Cat>
          rows={categorias}
          columns={categoriaColumns}
          scrollX={1100}
          empty="Nenhuma conta no plano. Clique em Nova conta do plano."
        />
      </FormCard>

      <CrudDialog open={openConta} onOpenChange={setOpenConta} title="Nova conta">
        <Form<ContaForm>
          form={formConta}
          layout="vertical"
          initialValues={{ tipo: "banco", saldoInicial: 0 }}
          onFinish={(values) => {
            const fd = new FormData();
            fd.set("nome", values.nome);
            fd.set("tipo", values.tipo);
            fd.set("saldoInicial", String(values.saldoInicial ?? 0));
            start(async () => {
              await criarConta(fd);
              feedback.success("Conta criada");
              setOpenConta(false);
              formConta.resetFields();
              router.refresh();
            });
          }}
        >
          <Form.Item name="nome" label="Nome" rules={[{ required: true }]}>
            <Input placeholder="Ex.: Banco Itaú" />
          </Form.Item>
          <Form.Item name="tipo" label="Tipo">
            <Select options={TIPOS_CONTA_CAIXA.map((t) => ({ value: t.value, label: t.label }))} />
          </Form.Item>
          <Form.Item name="saldoInicial" label="Saldo inicial (R$)">
            <InputNumber step={0.01} decimalSeparator="," style={{ width: "100%" }} />
          </Form.Item>
          <Button type="primary" htmlType="submit" loading={pending}>
            Criar conta
          </Button>
        </Form>
      </CrudDialog>

      <CrudDialog
        open={openCat}
        onOpenChange={(open) => { setOpenCat(open); if (!open) setCategoriaEditando(null); }}
        title={categoriaEditando ? "Editar conta do plano" : "Nova conta do plano"}
        description="Explique quando usar para ajudar quem faz os lançamentos."
      >
        <Form<CategoriaForm>
          form={formCat}
          layout="vertical"
          initialValues={{ tipo: "ambos", descricaoUso: "", impactaResultado: true, ativo: true }}
          onFinish={(values) => {
            const fd = new FormData();
            if (categoriaEditando) fd.set("id", categoriaEditando.id);
            fd.set("nome", values.nome);
            fd.set("tipo", values.tipo);
            fd.set("descricaoUso", values.descricaoUso || "");
            fd.set("grupoDre", values.grupoDre || "");
            fd.set("impactaResultado", String(values.impactaResultado !== false));
            fd.set("ativo", String(values.ativo !== false));
            start(async () => {
              const result = categoriaEditando ? await editarCategoria(fd) : await criarCategoria(fd);
              if (!result.ok) {
                feedback.error(result.error || "Não foi possível salvar");
                return;
              }
              feedback.success(categoriaEditando ? "Conta atualizada" : "Conta criada");
              setOpenCat(false);
              setCategoriaEditando(null);
              formCat.resetFields();
              router.refresh();
            });
          }}
        >
          <Form.Item name="nome" label="Nome do plano de contas" rules={[{ required: true, min: 2, max: 80 }]}>
            <Input placeholder="Ex.: Energia elétrica" maxLength={80} />
          </Form.Item>
          <Form.Item name="tipo" label="Tipo">
            <Select
              options={[
                { value: "entrada", label: "Entrada (receita)" },
                { value: "saida", label: "Saída (despesa)" },
                { value: "ambos", label: "Ambos" },
              ]}
            />
          </Form.Item>
          <Form.Item
            name="grupoDre"
            label="Grupo na DRE"
            rules={[{ required: true, message: "Escolha onde esta conta aparece na DRE" }]}
            extra="Use Fora da DRE para transferências, aportes, empréstimos e outras movimentações que não representam receita ou despesa."
          >
            <Select
              placeholder="Selecione o grupo"
              options={DRE_GRUPOS.filter((grupo) => grupo.tipo === "ambos" || grupo.tipo === tipoCategoria).map((grupo) => ({ value: grupo.value, label: grupo.label }))}
            />
          </Form.Item>
          <Form.Item name="descricaoUso" label="Quando usar" rules={[{ max: 300 }]}>
            <Input.TextArea rows={3} maxLength={300} showCount placeholder="Explique em linguagem simples quando escolher esta conta." />
          </Form.Item>
          <Form.Item name="impactaResultado" label="Considerar como receita ou despesa" valuePropName="checked">
            <Switch checkedChildren="Sim" unCheckedChildren="Não" />
          </Form.Item>
          {categoriaEditando ? (
            <Form.Item name="ativo" label="Conta ativa" valuePropName="checked">
              <Switch checkedChildren="Ativa" unCheckedChildren="Inativa" />
            </Form.Item>
          ) : null}
          <Button type="primary" htmlType="submit" loading={pending}>
            {categoriaEditando ? "Salvar alterações" : "Criar conta"}
          </Button>
        </Form>
      </CrudDialog>
    </ModuleFrame>
  );
}
