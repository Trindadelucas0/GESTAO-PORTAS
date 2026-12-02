BEGIN;

ALTER TABLE "Motor" ADD COLUMN "central220vInclusa" BOOLEAN NOT NULL DEFAULT false;

-- O cadastro legado está identificado pelo código e pelo nome. Um 40×40 real permanece intacto.
UPDATE "Motor"
SET "central220vInclusa" = true
WHERE id = 'ac_300' AND EXISTS (
  SELECT 1 FROM "Material"
  WHERE id = 'tubo_40x40' AND replace(lower(nome), '×', 'x') LIKE '%40x30%'
);

UPDATE "Proposta"
SET dados = jsonb_set(dados, '{medidas,tubo}', to_jsonb('Metalão de recuo 40×30 chapa 18'::text)),
    "updatedAt" = CURRENT_TIMESTAMP
WHERE status IN ('rascunho', 'pronta', 'enviado')
  AND tipo IN ('peca_completa', 'revendedor')
  AND replace(lower(dados #>> '{medidas,tubo}'), '×', 'x') LIKE '%40x40%'
  AND EXISTS (
    SELECT 1 FROM "Material"
    WHERE id = 'tubo_40x40' AND replace(lower(nome), '×', 'x') LIKE '%40x30%'
  );

UPDATE "Material"
SET id = 'tubo_40x30', nome = 'Metalão de recuo 40×30 chapa 18', unidade = 'barra'
WHERE id = 'tubo_40x40'
  AND replace(lower(nome), '×', 'x') LIKE '%40x30%'
  AND NOT EXISTS (SELECT 1 FROM "Material" WHERE id = 'tubo_40x30');

INSERT INTO "Material" (id, nome, categoria, unidade, custo)
VALUES ('tubo_40x30', 'Metalão de recuo 40×30 chapa 18', 'tubo', 'barra', 0)
ON CONFLICT (id) DO NOTHING;

COMMIT;
