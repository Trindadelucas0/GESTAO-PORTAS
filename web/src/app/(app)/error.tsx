"use client";

import { useEffect } from "react";
import { Button, Result, Typography } from "antd";

const { Text, Paragraph } = Typography;

/**
 * Error boundary do grupo (app).
 *
 * As páginas protegidas consultam o Prisma direto no servidor; sem isto, um
 * banco indisponível estoura a tela de erro crua do Next. O Next redige a
 * mensagem do servidor no cliente em produção, por isso o texto é genérico e
 * aponta a causa mais provável em vez de tentar ler o código do Prisma.
 */
export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[app] falha ao renderizar a página:", error);
  }, [error]);

  return (
    <Result
      status="500"
      title="Não foi possível carregar os dados"
      subTitle="Verifique se o banco de dados está disponível e tente novamente."
      extra={[
        <Button key="retry" type="primary" onClick={reset}>
          Tentar novamente
        </Button>,
        <Button key="reload" onClick={() => window.location.reload()}>
          Recarregar página
        </Button>,
      ]}
    >
      <Paragraph type="secondary" style={{ textAlign: "center" }}>
        Se o problema persistir, confirme que o serviço do PostgreSQL está rodando e consulte{" "}
        <Text code>/api/health</Text> para ver o estado da conexão.
      </Paragraph>
      {error.digest ? (
        <Paragraph type="secondary" style={{ textAlign: "center", fontSize: 12 }}>
          Referência: <Text code>{error.digest}</Text>
        </Paragraph>
      ) : null}
    </Result>
  );
}
