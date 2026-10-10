const { execFileSync } = require("child_process");

const password = process.env.APP_DB_PASSWORD || "";

if (!/^[A-Za-z0-9-]{16,}$/.test(password)) {
  console.error("[uaishop] APP_DB_PASSWORD precisa ter 16 ou mais letras, números ou hífens.");
  process.exit(1);
}

if (!process.env.DATABASE_URL) {
  console.error("[uaishop] A conexão de migração não está definida.");
  process.exit(1);
}

const sql = `
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'uaishop_app') THEN
    CREATE ROLE uaishop_app LOGIN PASSWORD '${password}';
  ELSE
    ALTER ROLE uaishop_app WITH LOGIN PASSWORD '${password}';
  END IF;
END
$$;

ALTER ROLE uaishop_app NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION;

DO $$
BEGIN
  EXECUTE format('GRANT CONNECT ON DATABASE %I TO uaishop_app', current_database());
END
$$;

REVOKE ALL ON SCHEMA public FROM uaishop_app;
GRANT USAGE ON SCHEMA public TO uaishop_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO uaishop_app;
GRANT USAGE, SELECT, UPDATE ON ALL SEQUENCES IN SCHEMA public TO uaishop_app;

ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO uaishop_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT USAGE, SELECT, UPDATE ON SEQUENCES TO uaishop_app;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = '_prisma_migrations'
  ) THEN
    REVOKE ALL ON TABLE public."_prisma_migrations" FROM uaishop_app;
  END IF;
END
$$;
`;

try {
  execFileSync(process.execPath, ["node_modules/prisma/build/index.js", "db", "execute", "--stdin"], {
    input: sql,
    env: process.env,
    stdio: ["pipe", "pipe", "pipe"],
  });
} catch (error) {
  const text = `${error.stdout || ""}\n${error.stderr || ""}`.split(password).join("[senha]");
  process.stderr.write(text);
  process.exit(1);
}

console.log("[uaishop] Usuário do banco da aplicação limitado a gravar dados.");
