-- Migração 3FN: cria tabelas de domínio, copia dados e remove colunas concatenadas.

CREATE TABLE IF NOT EXISTS "Estado" (
  "uf" TEXT PRIMARY KEY,
  "nome" TEXT NOT NULL
);

INSERT INTO "Estado" ("uf", "nome") VALUES
  ('AC','Acre'),('AL','Alagoas'),('AP','Amapá'),('AM','Amazonas'),
  ('BA','Bahia'),('CE','Ceará'),('DF','Distrito Federal'),('ES','Espírito Santo'),
  ('GO','Goiás'),('MA','Maranhão'),('MT','Mato Grosso'),('MS','Mato Grosso do Sul'),
  ('MG','Minas Gerais'),('PA','Pará'),('PB','Paraíba'),('PR','Paraná'),
  ('PE','Pernambuco'),('PI','Piauí'),('RJ','Rio de Janeiro'),('RN','Rio Grande do Norte'),
  ('RS','Rio Grande do Sul'),('RO','Rondônia'),('RR','Roraima'),('SC','Santa Catarina'),
  ('SP','São Paulo'),('SE','Sergipe'),('TO','Tocantins')
ON CONFLICT ("uf") DO NOTHING;

CREATE TABLE IF NOT EXISTS "Pais" (
  "id" TEXT PRIMARY KEY,
  "nome" TEXT NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS "TipoServico" (
  "id" TEXT PRIMARY KEY,
  "nome" TEXT NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS "Cidade" (
  "id" TEXT PRIMARY KEY,
  "nome" TEXT NOT NULL,
  "estado_uf" TEXT NOT NULL REFERENCES "Estado"("uf"),
  UNIQUE ("nome", "estado_uf")
);

CREATE TABLE IF NOT EXISTS "BrandPais" (
  "brand_id" TEXT NOT NULL REFERENCES "Brand"("id") ON DELETE CASCADE,
  "pais_id" TEXT NOT NULL REFERENCES "Pais"("id"),
  PRIMARY KEY ("brand_id", "pais_id")
);

INSERT INTO "Pais" ("id", "nome")
SELECT 'p_brasil', 'Brasil'
WHERE NOT EXISTS (SELECT 1 FROM "Pais" WHERE "nome" = 'Brasil');

INSERT INTO "Pais" ("id", "nome")
SELECT md5(trim(p.nome) || random()::text), trim(p.nome)
FROM (
  SELECT DISTINCT unnest(string_to_array(replace("pais_origem", '/', ','), ',')) AS nome
  FROM "Brand"
  WHERE "pais_origem" IS NOT NULL
  UNION
  SELECT DISTINCT "pais_fabricacao"
  FROM "Model"
  WHERE "pais_fabricacao" IS NOT NULL
) p
WHERE trim(p.nome) <> ''
  AND NOT EXISTS (SELECT 1 FROM "Pais" x WHERE x."nome" = trim(p.nome));

INSERT INTO "TipoServico" ("id", "nome")
SELECT md5(t.nome || random()::text), t.nome
FROM (
  SELECT DISTINCT "tipo_servico" AS nome FROM "Tractor" WHERE "tipo_servico" IS NOT NULL
  UNION SELECT 'Plantio'
  UNION SELECT 'Colheita'
  UNION SELECT 'Preparo de Solo'
  UNION SELECT 'Transporte'
  UNION SELECT 'Pecuária'
  UNION SELECT 'Misto/Outros'
) t
WHERE NOT EXISTS (SELECT 1 FROM "TipoServico" x WHERE x."nome" = t.nome);

ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "cpf" TEXT;
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "cnpj" TEXT;
UPDATE "User"
SET "cpf" = regexp_replace("cpf_cnpj", '\D', '', 'g')
WHERE "cpf_cnpj" IS NOT NULL
  AND length(regexp_replace("cpf_cnpj", '\D', '', 'g')) = 11
  AND "cpf" IS NULL;
UPDATE "User"
SET "cnpj" = regexp_replace("cpf_cnpj", '\D', '', 'g')
WHERE "cpf_cnpj" IS NOT NULL
  AND length(regexp_replace("cpf_cnpj", '\D', '', 'g')) = 14
  AND "cnpj" IS NULL;

ALTER TABLE "Model" ADD COLUMN IF NOT EXISTS "pais_id" TEXT;
UPDATE "Model" m
SET "pais_id" = p."id"
FROM "Pais" p
WHERE m."pais_id" IS NULL
  AND p."nome" = COALESCE(NULLIF(trim(m."pais_fabricacao"), ''), 'Brasil');
UPDATE "Model"
SET "pais_id" = (SELECT "id" FROM "Pais" WHERE "nome" = 'Brasil' LIMIT 1)
WHERE "pais_id" IS NULL;

INSERT INTO "BrandPais" ("brand_id", "pais_id")
SELECT b."id", p."id"
FROM "Brand" b
JOIN LATERAL unnest(string_to_array(replace(COALESCE(b."pais_origem", ''), '/', ','), ',')) AS raw(nome) ON true
JOIN "Pais" p ON p."nome" = trim(raw.nome)
ON CONFLICT DO NOTHING;

ALTER TABLE "Tractor" ADD COLUMN IF NOT EXISTS "cidade_id" TEXT;
ALTER TABLE "Tractor" ADD COLUMN IF NOT EXISTS "tipo_servico_id" TEXT;

INSERT INTO "Cidade" ("id", "nome", "estado_uf")
SELECT md5(loc.nome || loc.uf || random()::text), loc.nome, loc.uf
FROM (
  SELECT DISTINCT
    trim(regexp_replace("cidade_estado", '\s*-\s*[A-Za-z]{2}\s*$', '')) AS nome,
    upper(substring("cidade_estado" from '([A-Za-z]{2})\s*$')) AS uf
  FROM "Tractor"
  WHERE "cidade_estado" IS NOT NULL
) loc
WHERE loc.nome <> ''
  AND loc.uf IS NOT NULL
  AND EXISTS (SELECT 1 FROM "Estado" e WHERE e."uf" = loc.uf)
  AND NOT EXISTS (
    SELECT 1 FROM "Cidade" c WHERE c."nome" = loc.nome AND c."estado_uf" = loc.uf
  );

UPDATE "Tractor" t
SET "cidade_id" = c."id"
FROM "Cidade" c
WHERE t."cidade_id" IS NULL
  AND c."nome" = trim(regexp_replace(t."cidade_estado", '\s*-\s*[A-Za-z]{2}\s*$', ''))
  AND c."estado_uf" = upper(substring(t."cidade_estado" from '([A-Za-z]{2})\s*$'));

INSERT INTO "Cidade" ("id", "nome", "estado_uf")
SELECT 'c_fallback_go', 'Não informado', 'GO'
WHERE NOT EXISTS (SELECT 1 FROM "Cidade" WHERE "id" = 'c_fallback_go');

UPDATE "Tractor"
SET "cidade_id" = 'c_fallback_go'
WHERE "cidade_id" IS NULL;

UPDATE "Tractor" t
SET "tipo_servico_id" = ts."id"
FROM "TipoServico" ts
WHERE t."tipo_servico_id" IS NULL
  AND ts."nome" = t."tipo_servico";

UPDATE "Tractor"
SET "tipo_servico_id" = (SELECT "id" FROM "TipoServico" WHERE "nome" = 'Misto/Outros' LIMIT 1)
WHERE "tipo_servico_id" IS NULL;

ALTER TABLE "Model" ALTER COLUMN "pais_id" SET NOT NULL;
ALTER TABLE "Tractor" ALTER COLUMN "cidade_id" SET NOT NULL;
ALTER TABLE "Tractor" ALTER COLUMN "tipo_servico_id" SET NOT NULL;

DO $$ BEGIN
  ALTER TABLE "Model" ADD CONSTRAINT "Model_pais_id_fkey" FOREIGN KEY ("pais_id") REFERENCES "Pais"("id");
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "Tractor" ADD CONSTRAINT "Tractor_cidade_id_fkey" FOREIGN KEY ("cidade_id") REFERENCES "Cidade"("id");
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "Tractor" ADD CONSTRAINT "Tractor_tipo_servico_id_fkey" FOREIGN KEY ("tipo_servico_id") REFERENCES "TipoServico"("id");
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE UNIQUE INDEX IF NOT EXISTS "User_cpf_key" ON "User"("cpf");
CREATE UNIQUE INDEX IF NOT EXISTS "User_cnpj_key" ON "User"("cnpj");

ALTER TABLE "User" DROP COLUMN IF EXISTS "cpf_cnpj";
ALTER TABLE "Brand" DROP COLUMN IF EXISTS "pais_origem";
ALTER TABLE "Model" DROP COLUMN IF EXISTS "pais_fabricacao";
ALTER TABLE "Tractor" DROP COLUMN IF EXISTS "cidade_estado";
ALTER TABLE "Tractor" DROP COLUMN IF EXISTS "tipo_servico";
