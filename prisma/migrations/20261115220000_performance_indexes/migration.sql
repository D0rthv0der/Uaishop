-- Índices para listagens, ACL de mídia e lookups quentes
CREATE INDEX IF NOT EXISTS "Tractor_is_active_created_at_idx" ON "Tractor"("is_active", "created_at");
CREATE INDEX IF NOT EXISTS "Tractor_user_id_created_at_idx" ON "Tractor"("user_id", "created_at");
CREATE INDEX IF NOT EXISTS "Tractor_model_id_idx" ON "Tractor"("model_id");
CREATE INDEX IF NOT EXISTS "Tractor_cidade_id_idx" ON "Tractor"("cidade_id");
CREATE INDEX IF NOT EXISTS "Tractor_tipo_servico_id_idx" ON "Tractor"("tipo_servico_id");
CREATE INDEX IF NOT EXISTS "Tractor_preco_idx" ON "Tractor"("preco");
CREATE INDEX IF NOT EXISTS "Tractor_horas_uso_idx" ON "Tractor"("horas_uso");
CREATE INDEX IF NOT EXISTS "Tractor_ano_fabricacao_idx" ON "Tractor"("ano_fabricacao");

CREATE INDEX IF NOT EXISTS "TractorImage_image_url_idx" ON "TractorImage"("image_url");
CREATE INDEX IF NOT EXISTS "TractorVideo_video_url_idx" ON "TractorVideo"("video_url");

CREATE INDEX IF NOT EXISTS "Favorite_tractor_id_idx" ON "Favorite"("tractor_id");

CREATE INDEX IF NOT EXISTS "Notification_tractor_id_tipo_created_at_idx" ON "Notification"("tractor_id", "tipo", "created_at");

CREATE INDEX IF NOT EXISTS "PasswordResetToken_user_id_created_at_idx" ON "PasswordResetToken"("user_id", "created_at");
