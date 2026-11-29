-- Um aviso aberto por pessoa, anúncio, tipo, preço novo e estado de leitura.
DELETE FROM "Notification" AS repetido
USING "Notification" AS original
WHERE repetido."id" > original."id"
  AND repetido."user_id" = original."user_id"
  AND repetido."tractor_id" = original."tractor_id"
  AND repetido."tipo" = original."tipo"
  AND repetido."preco_novo" = original."preco_novo"
  AND repetido."lida" = original."lida";

CREATE UNIQUE INDEX "Notification_user_id_tractor_id_tipo_preco_novo_lida_key"
ON "Notification" ("user_id", "tractor_id", "tipo", "preco_novo", "lida");
