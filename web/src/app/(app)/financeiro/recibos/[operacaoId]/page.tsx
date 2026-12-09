import { notFound } from "next/navigation";
import { obterRecibo } from "@/models/services/recibos";
import { EditorRecibo } from "@/components/modules/financeiro/EditorRecibo";

export default async function ReciboPage({ params }: { params: Promise<{ operacaoId: string }> }) {
  const { operacaoId } = await params;
  const item = await obterRecibo(operacaoId);
  if (!item?.dados) notFound();
  return <EditorRecibo operacaoId={operacaoId} inicial={item.dados} status={item.recibo?.status || "novo"} motivo={item.recibo?.motivoCancelamento || ""} />;
}
