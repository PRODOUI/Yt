// Generate an SQL Editor equivalent of Drizzle's committed migrations. No DB connection needed.
import { readMigrationFiles } from "drizzle-orm/migrator";
import { mkdir, writeFile } from "node:fs/promises";
const migrations = readMigrationFiles({ migrationsFolder: "./drizzle" });
const blocks = migrations.map(
  (m, i) =>
    `DO $athar_migration_${i}$\nBEGIN\n  IF EXISTS (SELECT 1 FROM drizzle.__drizzle_migrations WHERE created_at=${m.folderMillis} AND hash <> '${m.hash}') THEN RAISE EXCEPTION 'Migration fingerprint mismatch; aborting without changes.'; END IF;\n  IF NOT EXISTS (SELECT 1 FROM drizzle.__drizzle_migrations WHERE hash='${m.hash}' AND created_at=${m.folderMillis}) THEN\n    ${i === 0 ? "IF to_regclass('public.koora_users') IS NOT NULL THEN RAISE EXCEPTION 'Existing Athar database: use the existing-installation upgrade in DEPLOY-VERCEL.md. Nothing was changed.'; END IF;\n    " : ""}${m.sql.join("\n")}\n    INSERT INTO drizzle.__drizzle_migrations(hash,created_at) VALUES ('${m.hash}',${m.folderMillis});\n  END IF;\nEND\n$athar_migration_${i}$;`,
);
await mkdir("supabase", { recursive: true });
await writeFile(
  "supabase/SETUP.sql",
  `-- ATHAR: for a NEW Supabase project. Run in SQL Editor as the database owner.\n-- Generated from drizzle/*.sql. Transactional, versioned and repeatable.\n-- Does not create an admin, public storage policies, or database passwords.\n-- Existing unversioned installations: follow the upgrade instructions.\nBEGIN;\nSELECT pg_advisory_xact_lock(hashtext('athar:install'));\nSET LOCAL search_path TO public;\nCREATE SCHEMA IF NOT EXISTS drizzle;\nCREATE TABLE IF NOT EXISTS drizzle.__drizzle_migrations (id serial PRIMARY KEY, hash text NOT NULL, created_at bigint);\n${blocks.join("\n\n")}\nCOMMIT;\n`,
);
console.log(
  `Created supabase/SETUP.sql from ${migrations.length} checked-in migrations.`,
);
