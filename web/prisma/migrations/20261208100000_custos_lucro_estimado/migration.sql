BEGIN;

ALTER TABLE "PropostaItem"
  ADD COLUMN "custoUnitario" DOUBLE PRECISION,
  ADD COLUMN "materialId" TEXT;

CREATE INDEX "PropostaItem_materialId_idx" ON "PropostaItem"("materialId");

ALTER TABLE "PropostaItem"
  ADD CONSTRAINT "PropostaItem_materialId_fkey"
  FOREIGN KEY ("materialId") REFERENCES "Material"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

COMMIT;
