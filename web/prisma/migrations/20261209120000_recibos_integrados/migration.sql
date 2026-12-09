CREATE TABLE "ReciboSequencia" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "ultimo" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "ReciboSequencia_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Recibo" (
    "id" TEXT NOT NULL,
    "operacaoId" TEXT NOT NULL,
    "numero" INTEGER,
    "status" TEXT NOT NULL DEFAULT 'rascunho',
    "descricao" TEXT NOT NULL DEFAULT '',
    "observacoes" TEXT NOT NULL DEFAULT '',
    "corTema" TEXT NOT NULL DEFAULT '#0f766e',
    "dados" JSONB,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finalizadoEm" TIMESTAMP(3),
    "canceladoEm" TIMESTAMP(3),
    "motivoCancelamento" TEXT NOT NULL DEFAULT '',
    CONSTRAINT "Recibo_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Recibo_operacaoId_key" ON "Recibo"("operacaoId");
CREATE UNIQUE INDEX "Recibo_numero_key" ON "Recibo"("numero");
CREATE INDEX "Recibo_status_criadoEm_idx" ON "Recibo"("status", "criadoEm");
