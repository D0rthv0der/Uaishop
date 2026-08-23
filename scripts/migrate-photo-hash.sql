-- Fingerprint única de cada foto de anúncio (SHA-256).
-- Linhas antigas recebem um hash placeholder para não quebrar o UNIQUE.

ALTER TABLE "TractorImage" ADD COLUMN IF NOT EXISTS "content_hash" TEXT;

UPDATE "TractorImage"
SET "content_hash" = 'legacy:' || id
WHERE "content_hash" IS NULL;

ALTER TABLE "TractorImage" ALTER COLUMN "content_hash" SET NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS "TractorImage_content_hash_key"
  ON "TractorImage" ("content_hash");
