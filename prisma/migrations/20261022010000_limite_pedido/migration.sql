CREATE TABLE IF NOT EXISTS "LimitePedido" (
    "chave" TEXT NOT NULL,
    "marcas" JSONB NOT NULL,
    "atualizado_em" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LimitePedido_pkey" PRIMARY KEY ("chave")
);
