-- CreateTable
CREATE TABLE IF NOT EXISTS "EventoSeguranca" (
    "id" TEXT NOT NULL,
    "tipo" TEXT NOT NULL,
    "ip" TEXT NOT NULL DEFAULT '',
    "email" TEXT NOT NULL DEFAULT '',
    "detalhe" TEXT NOT NULL DEFAULT '',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EventoSeguranca_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "EventoSeguranca_tipo_created_at_idx" ON "EventoSeguranca"("tipo", "created_at");
