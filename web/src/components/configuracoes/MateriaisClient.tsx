"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AutoComplete, Button, Checkbox, Col, Input, InputNumber, Row, Segmented, Tag, Typography } from "antd";
import { PlusOutlined } from "@ant-design/icons";
import { Field } from "@/components/patterns";
import {
  ModuleFrame,
  DataTable,
  KpiStrip,
  QuickLinks,
  type Column,
} from "@/components/ModuleFrame";
import {
  CrudDialog,
  DeleteButton,
  EditButton,
  ListToolbar,
  RowActions,
} from "@/components/patterns/CrudDialog";
import { useFeedback } from "@/lib/feedback";
import { money } from "@/lib/utils";
import { parseNumero, slugId } from "@/models/calc/catalogoIds";

const { Text } = Typography;

export type MaterialRow = {
  id: string;
  nome: string;
  categoria: string;
  unidade: string;
  custo: number;
};

export type MotorRow = {
  id: string;
  nome: string;
  tipo: string;
  cap: number;
  custo: number;
  central220vInclusa: boolean;
};

export type ActionResult = { ok: boolean; error?: string };

type Acoes = {
  criar: (formData: FormData) => Promise<ActionResult>;
  atualizar: (id: string, formData: FormData) => Promise<ActionResult>;
  excluir: (id: string) => Promise<ActionResult>;
};

function precoComMargem(custo: number, margemPct: number) {
  const m = Number(margemPct) || 0;
  if (m >= 100) return Math.round(custo * 100) / 100;
  return Math.round((Number(custo) / (1 - m / 100)) * 100) / 100;
}

function custoDoPreco(preco: number, margemPct: number) {
  const m = Number(margemPct) || 0;
  if (m >= 100) return Math.round(preco * 100) / 100;
  return Math.round(Number(preco) * (1 - m / 100) * 100) / 100;
}

function fmt(n: number) {
  return (Math.round((Number(n) || 0) * 100) / 100).toFixed(2).replace(".", ",");
}

/** Custo + preços derivados: digitar qualquer um dos três recalcula os outros. */
function PrecoFields({
  custoInicial,
  margemCliente,
  margemParceiro,
}: {
  custoInicial: number;
  margemCliente: number;
  margemParceiro: number;
}) {
  const [vals, setVals] = useState(() => ({
    custo: fmt(custoInicial),
    cliente: fmt(precoComMargem(custoInicial, margemCliente)),
    parceiro: fmt(precoComMargem(custoInicial, margemParceiro)),
  }));

  function fromCusto(raw: string) {
    const c = parseNumero(raw);
    setVals({
      custo: raw,
      cliente: fmt(precoComMargem(c, margemCliente)),
      parceiro: fmt(precoComMargem(c, margemParceiro)),
    });
  }
  function fromCliente(raw: string) {
    const c = custoDoPreco(parseNumero(raw), margemCliente);
    setVals({ custo: fmt(c), cliente: raw, parceiro: fmt(precoComMargem(c, margemParceiro)) });
  }
  function fromParceiro(raw: string) {
    const c = custoDoPreco(parseNumero(raw), margemParceiro);
    setVals({ custo: fmt(c), cliente: fmt(precoComMargem(c, margemCliente)), parceiro: raw });
  }

  return (
    <>
      <Col xs={24} md={8}>
        <Field label="Custo (R$)">
          <Input
            name="custo"
            inputMode="decimal"
            value={vals.custo}
            onChange={(e) => fromCusto(e.target.value)}
          />
        </Field>
      </Col>
      <Col xs={24} md={8}>
        <Field label={`Preço cliente (margem ${margemCliente}%)`}>
          <Input inputMode="decimal" value={vals.cliente} onChange={(e) => fromCliente(e.target.value)} />
        </Field>
      </Col>
      <Col xs={24} md={8}>
        <Field label={`Preço parceiro (margem ${margemParceiro}%)`}>
          <Input
            inputMode="decimal"
            value={vals.parceiro}
            onChange={(e) => fromParceiro(e.target.value)}
          />
        </Field>
      </Col>
      <Col xs={24}>
        <Text type="secondary" style={{ fontSize: 12, display: "block", marginBottom: 16 }}>
          Só o custo é gravado. Cliente e parceiro são calculados por custo ÷ (1 − margem) — digitar
          um preço aqui recalcula o custo. As margens ficam em Configurações → Margens.
        </Text>
      </Col>
    </>
  );
}

function IdField({ editandoId, nome }: { editandoId: string | null; nome: string }) {
  const [id, setId] = useState("");

  if (editandoId) {
    return (
      <Field label="ID técnico (não editável)">
        <Input value={editandoId} readOnly disabled />
        <input type="hidden" name="id" value={editandoId} />
      </Field>
    );
  }

  return (
    <Field label="ID técnico (opcional — gerado pelo nome)">
      <Input
        name="id"
        value={id}
        placeholder={slugId(nome) || "ex.: guia_7"}
        onChange={(e) => setId(slugId(e.target.value))}
      />
    </Field>
  );
}

function MaterialForm({
  editando,
  categorias,
  unidades,
  margemCliente,
  margemParceiro,
  action,
  onSuccess,
}: {
  editando: MaterialRow | null;
  categorias: string[];
  unidades: string[];
  margemCliente: number;
  margemParceiro: number;
  action: (formData: FormData) => Promise<ActionResult>;
  onSuccess: () => void;
}) {
  const feedback = useFeedback();
  const [pending, start] = useTransition();
  const [nome, setNome] = useState(editando?.nome || "");
  const [categoria, setCategoria] = useState(editando?.categoria || "");
  const [unidade, setUnidade] = useState(editando?.unidade || "un");

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        fd.set("categoria", categoria);
        fd.set("unidade", unidade);
        start(async () => {
          const res = await action(fd);
          if (!res.ok) {
            feedback.error(res.error || "Erro ao salvar");
            return;
          }
          feedback.success("Salvo");
          onSuccess();
        });
      }}
    >
      <Row gutter={16}>
        <Col xs={24} md={12}>
          <Field label="Nome">
            <Input name="nome" required value={nome} onChange={(e) => setNome(e.target.value)} />
          </Field>
        </Col>
        <Col xs={24} md={12}>
          <IdField editandoId={editando?.id ?? null} nome={nome} />
        </Col>
        <Col xs={24} md={12}>
          <Field label="Categoria">
            <AutoComplete
              value={categoria}
              onChange={setCategoria}
              options={categorias.map((c) => ({ value: c }))}
              filterOption={(input, option) =>
                String(option?.value || "").toLowerCase().includes(input.toLowerCase())
              }
              style={{ width: "100%" }}
            />
          </Field>
        </Col>
        <Col xs={24} md={12}>
          <Field label="Unidade">
            <AutoComplete
              value={unidade}
              onChange={setUnidade}
              options={unidades.map((u) => ({ value: u }))}
              style={{ width: "100%" }}
            />
          </Field>
        </Col>
        <PrecoFields
          custoInicial={editando?.custo ?? 0}
          margemCliente={margemCliente}
          margemParceiro={margemParceiro}
        />
      </Row>
      <Button type="primary" htmlType="submit" loading={pending}>
        {editando ? "Salvar alterações" : "Cadastrar"}
      </Button>
    </form>
  );
}

function MotorForm({
  editando,
  tipos,
  margemCliente,
  margemParceiro,
  action,
  onSuccess,
}: {
  editando: MotorRow | null;
  tipos: string[];
  margemCliente: number;
  margemParceiro: number;
  action: (formData: FormData) => Promise<ActionResult>;
  onSuccess: () => void;
}) {
  const feedback = useFeedback();
  const [pending, start] = useTransition();
  const [nome, setNome] = useState(editando?.nome || "");
  const [tipo, setTipo] = useState(editando?.tipo || "AC");
  const [cap, setCap] = useState<number>(editando?.cap ?? 200);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        fd.set("tipo", tipo);
        fd.set("cap", String(cap));
        start(async () => {
          const res = await action(fd);
          if (!res.ok) {
            feedback.error(res.error || "Erro ao salvar");
            return;
          }
          feedback.success("Salvo");
          onSuccess();
        });
      }}
    >
      <Row gutter={16}>
        <Col xs={24} md={12}>
          <Field label="Nome">
            <Input name="nome" required value={nome} onChange={(e) => setNome(e.target.value)} />
          </Field>
        </Col>
        <Col xs={24} md={12}>
          <IdField editandoId={editando?.id ?? null} nome={nome} />
        </Col>
        <Col xs={24} md={12}>
          <Field label="Tipo">
            <AutoComplete
              value={tipo}
              onChange={setTipo}
              options={tipos.map((t) => ({ value: t }))}
              style={{ width: "100%" }}
            />
          </Field>
        </Col>
        <Col xs={24} md={12}>
          <Field label="Capacidade (kg)">
            <InputNumber
              min={0}
              step={1}
              value={cap}
              onChange={(v) => setCap(Number(v ?? 0))}
              style={{ width: "100%" }}
            />
          </Field>
        </Col>
        <Col span={24} style={{ marginBottom: 16 }}>
          <Checkbox name="central220vInclusa" defaultChecked={editando?.central220vInclusa}>
            Central 220 V inclusa no kit
          </Checkbox>
        </Col>
        <PrecoFields
          custoInicial={editando?.custo ?? 0}
          margemCliente={margemCliente}
          margemParceiro={margemParceiro}
        />
      </Row>
      <Button type="primary" htmlType="submit" loading={pending}>
        {editando ? "Salvar alterações" : "Cadastrar"}
      </Button>
    </form>
  );
}

export function MateriaisClient({
  materiais,
  motores,
  margemCliente,
  margemParceiro,
  idsCalculoMaterial,
  idsCalculoMotor,
  acoesMaterial,
  acoesMotor,
}: {
  materiais: MaterialRow[];
  motores: MotorRow[];
  margemCliente: number;
  margemParceiro: number;
  idsCalculoMaterial: string[];
  idsCalculoMotor: string[];
  acoesMaterial: Acoes;
  acoesMotor: Acoes;
}) {
  const router = useRouter();
  const feedback = useFeedback();
  const [aba, setAba] = useState<"materiais" | "motores">("materiais");
  const [busca, setBusca] = useState("");

  const [matOpen, setMatOpen] = useState(false);
  const [matEdit, setMatEdit] = useState<MaterialRow | null>(null);

  const [motOpen, setMotOpen] = useState(false);
  const [motEdit, setMotEdit] = useState<MotorRow | null>(null);

  const [pendingDel, startDel] = useTransition();

  const usadoMat = useMemo(() => new Set(idsCalculoMaterial), [idsCalculoMaterial]);
  const usadoMot = useMemo(() => new Set(idsCalculoMotor), [idsCalculoMotor]);

  const categorias = useMemo(
    () => Array.from(new Set(materiais.map((m) => m.categoria).filter(Boolean))).sort(),
    [materiais]
  );
  const unidades = useMemo(
    () =>
      Array.from(new Set([...materiais.map((m) => m.unidade), "un", "m", "m²"].filter(Boolean))).sort(),
    [materiais]
  );
  const tipos = useMemo(
    () => Array.from(new Set([...motores.map((m) => m.tipo), "AC", "Nobreak"].filter(Boolean))).sort(),
    [motores]
  );

  const q = busca.trim().toLowerCase();
  const materiaisFiltrados = useMemo(
    () =>
      !q
        ? materiais
        : materiais.filter((m) =>
            [m.nome, m.id, m.categoria, m.unidade].some((v) => v.toLowerCase().includes(q))
          ),
    [materiais, q]
  );
  const motoresFiltrados = useMemo(
    () =>
      !q
        ? motores
        : motores.filter((m) =>
            [m.nome, m.id, m.tipo, String(m.cap)].some((v) => v.toLowerCase().includes(q))
          ),
    [motores, q]
  );

  function fecharMaterial() {
    setMatOpen(false);
    setMatEdit(null);
    router.refresh();
  }
  function fecharMotor() {
    setMotOpen(false);
    setMotEdit(null);
    router.refresh();
  }

  function excluirMaterial(m: MaterialRow) {
    startDel(async () => {
      const res = await acoesMaterial.excluir(m.id);
      if (!res.ok) {
        feedback.error(res.error || "Erro ao excluir");
        return;
      }
      feedback.success("Excluído");
      router.refresh();
    });
  }

  function excluirMotor(m: MotorRow) {
    startDel(async () => {
      const res = await acoesMotor.excluir(m.id);
      if (!res.ok) {
        feedback.error(res.error || "Erro ao excluir");
        return;
      }
      feedback.success("Excluído");
      router.refresh();
    });
  }

  const emMateriais = aba === "materiais";

  const matColumns: Column<MaterialRow>[] = [
    {
      title: "Material",
      key: "material",
      render: (_, m) => (
        <span>
          <Text strong>{m.nome}</Text>
          {usadoMat.has(m.id) ? (
            <Tag style={{ marginInlineStart: 8 }} color="blue">
              cálculo
            </Tag>
          ) : null}
        </span>
      ),
    },
    {
      title: "ID",
      dataIndex: "id",
      width: 150,
      render: (v: string) => <Text code style={{ fontSize: 12 }}>{v}</Text>,
    },
    { title: "Cat.", dataIndex: "categoria", width: 130 },
    { title: "Un.", dataIndex: "unidade", width: 80 },
    {
      title: "Custo",
      dataIndex: "custo",
      align: "right",
      width: 120,
      sorter: (a, b) => a.custo - b.custo,
      render: (v: number) => <span className="tabular">{money(v)}</span>,
    },
    {
      title: "Cliente",
      key: "cliente",
      align: "right",
      width: 120,
      render: (_, m) => <span className="tabular">{money(precoComMargem(m.custo, margemCliente))}</span>,
    },
    {
      title: "Parceiro",
      key: "parceiro",
      align: "right",
      width: 120,
      render: (_, m) => (
        <span className="tabular">{money(precoComMargem(m.custo, margemParceiro))}</span>
      ),
    },
    {
      title: "Ações",
      key: "acoes",
      align: "right",
      width: 180,
      render: (_, m) => (
        <RowActions>
          <EditButton
            onClick={() => {
              setMatEdit(m);
              setMatOpen(true);
            }}
          />
          <DeleteButton
            title={`Excluir "${m.nome}"?`}
            description={
              usadoMat.has(m.id)
                ? `Atenção: o ID "${m.id}" é usado pelo motor de cálculo. Sem ele o orçamento passa a usar o valor padrão interno.`
                : "Esta ação não pode ser desfeita."
            }
            loading={pendingDel}
            onConfirm={() => excluirMaterial(m)}
          />
        </RowActions>
      ),
    },
  ];

  const motColumns: Column<MotorRow>[] = [
    {
      title: "Motor",
      key: "motor",
      render: (_, m) => (
        <span>
          <Text strong>{m.nome}</Text>
          {usadoMot.has(m.id) ? (
            <Tag style={{ marginInlineStart: 8 }} color="blue">
              cálculo
            </Tag>
          ) : null}
        </span>
      ),
    },
    {
      title: "ID",
      dataIndex: "id",
      width: 150,
      render: (v: string) => <Text code style={{ fontSize: 12 }}>{v}</Text>,
    },
    { title: "Tipo", dataIndex: "tipo", width: 120 },
    { title: "Cap. (kg)", dataIndex: "cap", align: "right", width: 110 },
    {
      title: "Custo",
      dataIndex: "custo",
      align: "right",
      width: 120,
      sorter: (a, b) => a.custo - b.custo,
      render: (v: number) => <span className="tabular">{money(v)}</span>,
    },
    {
      title: "Cliente",
      key: "cliente",
      align: "right",
      width: 120,
      render: (_, m) => <span className="tabular">{money(precoComMargem(m.custo, margemCliente))}</span>,
    },
    {
      title: "Parceiro",
      key: "parceiro",
      align: "right",
      width: 120,
      render: (_, m) => (
        <span className="tabular">{money(precoComMargem(m.custo, margemParceiro))}</span>
      ),
    },
    {
      title: "Ações",
      key: "acoes",
      align: "right",
      width: 180,
      render: (_, m) => (
        <RowActions>
          <EditButton
            onClick={() => {
              setMotEdit(m);
              setMotOpen(true);
            }}
          />
          <DeleteButton
            title={`Excluir "${m.nome}"?`}
            description={
              usadoMot.has(m.id)
                ? `Atenção: o ID "${m.id}" está em uma faixa das regras de cálculo. Sem ele o orçamento usa o custo padrão da faixa.`
                : "Esta ação não pode ser desfeita."
            }
            loading={pendingDel}
            onConfirm={() => excluirMotor(m)}
          />
        </RowActions>
      ),
    },
  ];

  return (
    <ModuleFrame
      title="Materiais e motores"
      subtitle="Catálogo de custos do orçamento. Preço = custo ÷ (1 − margem)."
      actions={
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={() => {
            if (emMateriais) {
              setMatEdit(null);
              setMatOpen(true);
            } else {
              setMotEdit(null);
              setMotOpen(true);
            }
          }}
        >
          {emMateriais ? "Novo material" : "Novo motor"}
        </Button>
      }
    >
      <QuickLinks
        links={[
          { href: "/configuracoes", label: "Gerais / margens" },
          { href: "/configuracoes/calculo", label: "Regras de cálculo" },
          { href: "/estoque", label: "Estoque" },
        ]}
      />

      <KpiStrip
        items={[
          { label: "Materiais", value: materiais.length },
          { label: "Motores", value: motores.length },
          {
            label: "Margem cliente",
            value: `${margemCliente}%`,
            href: "/configuracoes",
            hint: "Editar em Configurações",
          },
          {
            label: "Margem parceiro",
            value: `${margemParceiro}%`,
            href: "/configuracoes",
            hint: "Editar em Configurações",
          },
        ]}
      />

      <ListToolbar
        search={busca}
        onSearchChange={setBusca}
        searchPlaceholder={emMateriais ? "Buscar material, ID, categoria…" : "Buscar motor, ID, tipo…"}
        actions={
          <Segmented
            value={aba}
            onChange={(v) => setAba(v as "materiais" | "motores")}
            options={[
              { value: "materiais", label: `Materiais (${materiais.length})` },
              { value: "motores", label: `Motores (${motores.length})` },
            ]}
          />
        }
      />

      {emMateriais ? (
        <DataTable<MaterialRow>
          rows={materiaisFiltrados}
          columns={matColumns}
          scrollX={1100}
          pageSize={25}
          empty={
            materiais.length === 0
              ? "Nenhum material cadastrado. Clique em Novo material."
              : "Nenhum resultado para a busca."
          }
        />
      ) : (
        <DataTable<MotorRow>
          rows={motoresFiltrados}
          columns={motColumns}
          scrollX={1100}
          pageSize={25}
          empty={
            motores.length === 0
              ? "Nenhum motor cadastrado. Clique em Novo motor."
              : "Nenhum resultado para a busca."
          }
        />
      )}

      <CrudDialog
        open={matOpen}
        onOpenChange={(v) => {
          if (!v) {
            setMatOpen(false);
            setMatEdit(null);
          } else setMatOpen(true);
        }}
        title={matEdit ? "Editar material" : "Novo material"}
        description="O custo alimenta o orçamento; os preços vêm das margens."
        wide
      >
        <MaterialForm
          key={matEdit?.id || "novo-material"}
          editando={matEdit}
          categorias={categorias}
          unidades={unidades}
          margemCliente={margemCliente}
          margemParceiro={margemParceiro}
          action={async (fd) =>
            matEdit ? acoesMaterial.atualizar(matEdit.id, fd) : acoesMaterial.criar(fd)
          }
          onSuccess={fecharMaterial}
        />
      </CrudDialog>

      <CrudDialog
        open={motOpen}
        onOpenChange={(v) => {
          if (!v) {
            setMotOpen(false);
            setMotEdit(null);
          } else setMotOpen(true);
        }}
        title={motEdit ? "Editar motor" : "Novo motor"}
        description="O custo alimenta o orçamento; os preços vêm das margens."
        wide
      >
        <MotorForm
          key={motEdit?.id || "novo-motor"}
          editando={motEdit}
          tipos={tipos}
          margemCliente={margemCliente}
          margemParceiro={margemParceiro}
          action={async (fd) => (motEdit ? acoesMotor.atualizar(motEdit.id, fd) : acoesMotor.criar(fd))}
          onSuccess={fecharMotor}
        />
      </CrudDialog>
    </ModuleFrame>
  );
}
