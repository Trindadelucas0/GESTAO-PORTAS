-- Documento comercial da proposta (PDF), sem alterar o cálculo da Denara.
-- valorFinal e calcSnapshot continuam sendo a apuração. Os campos abaixo
-- guardam só o que o cliente vê no PDF: textos, tema, desconto e itens.
-- Seguro para rodar mais de uma vez (IF NOT EXISTS).

ALTER TABLE "Proposta" ADD COLUMN IF NOT EXISTS "tituloDocumento" TEXT NOT NULL DEFAULT '';
ALTER TABLE "Proposta" ADD COLUMN IF NOT EXISTS "introducao" TEXT NOT NULL DEFAULT '';
ALTER TABLE "Proposta" ADD COLUMN IF NOT EXISTS "escopo" TEXT NOT NULL DEFAULT '';
ALTER TABLE "Proposta" ADD COLUMN IF NOT EXISTS "condicoesDocumento" TEXT NOT NULL DEFAULT '';
ALTER TABLE "Proposta" ADD COLUMN IF NOT EXISTS "prazoExecucao" TEXT NOT NULL DEFAULT '';
ALTER TABLE "Proposta" ADD COLUMN IF NOT EXISTS "observacoesDocumento" TEXT NOT NULL DEFAULT '';
ALTER TABLE "Proposta" ADD COLUMN IF NOT EXISTS "validadeDias" INTEGER NOT NULL DEFAULT 30;
ALTER TABLE "Proposta" ADD COLUMN IF NOT EXISTS "descontoTipo" TEXT;
ALTER TABLE "Proposta" ADD COLUMN IF NOT EXISTS "descontoValor" DOUBLE PRECISION NOT NULL DEFAULT 0;
ALTER TABLE "Proposta" ADD COLUMN IF NOT EXISTS "corTema" TEXT NOT NULL DEFAULT '#C62828';
ALTER TABLE "Proposta" ADD COLUMN IF NOT EXISTS "motivoRecusa" TEXT NOT NULL DEFAULT '';
ALTER TABLE "Proposta" ADD COLUMN IF NOT EXISTS "clienteDocumento" TEXT NOT NULL DEFAULT '';
ALTER TABLE "Proposta" ADD COLUMN IF NOT EXISTS "clienteEmailDoc" TEXT NOT NULL DEFAULT '';
ALTER TABLE "Proposta" ADD COLUMN IF NOT EXISTS "clienteTelefoneDoc" TEXT NOT NULL DEFAULT '';
ALTER TABLE "Proposta" ADD COLUMN IF NOT EXISTS "clienteEndereco" TEXT NOT NULL DEFAULT '';
ALTER TABLE "Proposta" ADD COLUMN IF NOT EXISTS "subtotalDocumento" DOUBLE PRECISION NOT NULL DEFAULT 0;
ALTER TABLE "Proposta" ADD COLUMN IF NOT EXISTS "totalDocumento" DOUBLE PRECISION NOT NULL DEFAULT 0;
ALTER TABLE "Proposta" ADD COLUMN IF NOT EXISTS "documentoSalvo" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Proposta" ADD COLUMN IF NOT EXISTS "logoDocumentoUrl" TEXT NOT NULL DEFAULT '';

CREATE TABLE IF NOT EXISTS "PropostaItem" (
    "id" TEXT NOT NULL,
    "propostaId" TEXT NOT NULL,
    "posicao" INTEGER NOT NULL,
    "descricao" TEXT NOT NULL,
    "detalhe" TEXT NOT NULL DEFAULT '',
    "unidade" TEXT NOT NULL DEFAULT 'un',
    "quantidade" DOUBLE PRECISION NOT NULL,
    "valorUnitario" DOUBLE PRECISION NOT NULL,
    "total" DOUBLE PRECISION NOT NULL,
    CONSTRAINT "PropostaItem_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "PropostaItem_propostaId_posicao_idx" ON "PropostaItem"("propostaId", "posicao");
CREATE INDEX IF NOT EXISTS "PropostaItem_descricao_idx" ON "PropostaItem"("descricao");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'PropostaItem_propostaId_fkey'
  ) THEN
    ALTER TABLE "PropostaItem"
      ADD CONSTRAINT "PropostaItem_propostaId_fkey"
      FOREIGN KEY ("propostaId") REFERENCES "Proposta"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;
