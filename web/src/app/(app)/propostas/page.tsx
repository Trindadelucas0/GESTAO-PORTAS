import Link from "next/link";
import { revalidatePath } from "next/cache";
import { Button, Space, DownloadOutlined, PlusOutlined } from "@/components/ui/antd";
import { prisma } from "@/models/db/prisma";
import { indicadoresDocumentos } from "@/models/services/documento/documentoService";
import { money } from "@/lib/utils";
import { KpiStrip, PageHeader } from "@/components/patterns";
import { FilterForm } from "@/components/patterns/FilterForm";
import { PropostasTable, type PropostaRow } from "@/components/modules/propostas/PropostasTable";
import { negarSemModulo } from "@/lib/permissao";
import { excluirPropostaCompleta } from "@/models/services/excluirPropostaCompleta";

function revalidarExclusaoProposta() {
  for (const path of [
    "/propostas",
    "/gestao",
    "/producao",
    "/expedicao",
    "/vendas",
    "/financeiro/receber",
    "/financeiro/fluxo",
    "/financeiro/relatorios",
    "/dashboard",
  ]) {
    revalidatePath(path);
  }
}

async function deleteProposta(formData: FormData) {
  "use server";
  const bloqueio = await negarSemModulo("Orçamentos");
  if (bloqueio) return bloqueio;
  const id = String(formData.get("id") || "");
  if (!id) return { ok: false as const, error: "Proposta inválida." };
  try {
    const resultado = await excluirPropostaCompleta(id);
    if (!resultado.ok) return resultado;
    revalidarExclusaoProposta();
    return resultado;
  } catch (error) {
    console.error("Falha ao excluir proposta e registros derivados", error);
    return {
      ok: false as const,
      error: "Não foi possível excluir a proposta. Tente novamente.",
    };
  }
}

const ATALHOS = [
  { href: "/propostas/nova", label: "Porta" },
  { href: "/propostas/nova?tipo=revendedor", label: "Revendedor" },
  { href: "/propostas/nova?tipo=materiais", label: "Materiais" },
  { href: "/propostas/nova?tipo=servicos", label: "Serviços" },
];

export default async function PropostasPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; tipo?: string }>;
}) {
  const sp = await searchParams;
  const q = (sp.q || "").trim();
  const status = sp.status || "";
  const tipo = sp.tipo || "";

  const list = await prisma.proposta.findMany({
    where: {
      AND: [
        q
          ? {
              OR: [
                { clienteNome: { contains: q, mode: "insensitive" } },
                { tipo: { contains: q, mode: "insensitive" } },
                { tituloDocumento: { contains: q, mode: "insensitive" } },
                ...(/^\d+$/.test(q) && Number(q) <= 2147483647 ? [{ numero: Number(q) }] : []),
              ],
            }
          : {},
        status ? { status } : {},
        tipo ? { tipo } : {},
      ],
    },
    orderBy: { updatedAt: "desc" },
  });

  const indicadores = await indicadoresDocumentos();

  const rows: PropostaRow[] = list.map((p) => ({
    id: p.id,
    numero: p.numero,
    clienteNome: p.clienteNome || "",
    tipo: p.tipo,
    status: p.status,
    valorFinal: p.valorFinal,
  }));

  return (
    <div className="page-enter">
      <PageHeader
        title="Propostas"
        subtitle="Orçamentos de porta e a proposta comercial em PDF (itens, tema, condições e aceite)."
        actions={
          <>
            <Button icon={<DownloadOutlined />} href="/api/propostas/export">
              Exportar Excel
            </Button>
            <Link href="/propostas/nova">
              <Button type="primary" icon={<PlusOutlined />}>
                Nova proposta
              </Button>
            </Link>
          </>
        }
      />

      <FilterForm
        basePath="/propostas"
        searchValue={q}
        searchPlaceholder="Buscar cliente ou tipo…"
        selects={[
          {
            name: "status",
            value: status,
            options: [
              { value: "", label: "Todos os status" },
              { value: "rascunho", label: "Rascunho" },
              { value: "enviado", label: "Enviado" },
              { value: "pronta", label: "Pronta" },
              { value: "aprovada", label: "Aprovada" },
              { value: "recusada", label: "Recusada" },
              { value: "expirada", label: "Expirada" },
            ],
          },
          {
            name: "tipo",
            value: tipo,
            options: [
              { value: "", label: "Todos os tipos" },
              { value: "peca_completa", label: "Porta" },
              { value: "revendedor", label: "Revendedor" },
              { value: "materiais", label: "Materiais" },
              { value: "servicos", label: "Serviços" },
            ],
          },
        ]}
      />

      <KpiStrip
        items={[
          { label: "Em aberto", value: indicadores.emAberto, hint: "Rascunho, pronta ou enviada" },
          { label: "Em negociação", value: money(indicadores.valorEmNegociacao), hint: "Soma das propostas em aberto" },
          {
            label: "Aprovado no mês",
            value: money(indicadores.valorAprovadoNoMes),
            hint: `${indicadores.aprovadasNoMes} proposta(s)`,
            tone: "ok",
          },
          {
            label: "Taxa de aprovação",
            value: indicadores.taxaAprovacao == null ? "—" : `${indicadores.taxaAprovacao}%`,
            hint: "Aprovadas sobre decididas",
          },
        ]}
      />

      <Space wrap size={4} style={{ marginBottom: 16 }}>
        {ATALHOS.map((a) => (
          <Link key={a.href} href={a.href}>
            <Button size="small">{a.label}</Button>
          </Link>
        ))}
        <Link href="/gestao">
          <Button size="small" type="dashed" danger>
            Gestão / aprovar
          </Button>
        </Link>
      </Space>

      <PropostasTable
        rows={rows}
        excluir={deleteProposta}
        empty="Nenhuma proposta encontrada. Crie a primeira ou ajuste os filtros."
      />
    </div>
  );
}
