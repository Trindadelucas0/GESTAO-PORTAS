ALTER TABLE "ContaFinanceira" ADD COLUMN "vendaId" TEXT;

ALTER TABLE "BaixaFinanceira"
  ADD COLUMN "operacaoId" TEXT NOT NULL DEFAULT gen_random_uuid()::text,
  ADD COLUMN "registradoPor" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "estornadoEm" TIMESTAMP(3),
  ADD COLUMN "estornoMotivo" TEXT NOT NULL DEFAULT '',
  ADD COLUMN "estornadoPor" TEXT NOT NULL DEFAULT '';

ALTER TABLE "ContaFinanceira"
  ADD CONSTRAINT "ContaFinanceira_compraId_fkey"
  FOREIGN KEY ("compraId") REFERENCES "Compra"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "ContaFinanceira"
  ADD CONSTRAINT "ContaFinanceira_vendaId_fkey"
  FOREIGN KEY ("vendaId") REFERENCES "Venda"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE INDEX "ContaFinanceira_grupoId_idx" ON "ContaFinanceira"("grupoId");
CREATE INDEX "ContaFinanceira_compraId_idx" ON "ContaFinanceira"("compraId");
CREATE INDEX "ContaFinanceira_vendaId_idx" ON "ContaFinanceira"("vendaId");
CREATE INDEX "BaixaFinanceira_operacaoId_idx" ON "BaixaFinanceira"("operacaoId");
CREATE INDEX "BaixaFinanceira_estornadoEm_idx" ON "BaixaFinanceira"("estornadoEm");
