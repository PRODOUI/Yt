// Read-only deployment preflight. Never prints credentials, usernames, URLs or signed tokens.
import "dotenv/config";
import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { sql } from "drizzle-orm";
import { createClient } from "@supabase/supabase-js";
import { existsSync } from "node:fs";
const full = process.argv.includes("--full");
async function check() {
  for (const f of [
    "package.json",
    "package-lock.json",
    "vercel.json",
    "supabase/SETUP.sql",
    "public/history/films/mask.mp4",
  ])
    if (!existsSync(f))
      throw new Error("Run from the extracted project root. Missing: " + f);
  const publicSecrets = Object.entries(process.env).filter(
    ([k, v]) =>
      v &&
      k.startsWith("NEXT_PUBLIC_") &&
      /(SERVICE_ROLE|SECRET_KEY|DATABASE_URL|API_FOOTBALL_KEY)/.test(k),
  );
  if (publicSecrets.length)
    throw new Error(
      "A privileged credential has a NEXT_PUBLIC_ prefix. Remove it and rotate it if any build was shared.",
    );
  console.log("OK: source layout and environment variable naming.");
  const value = process.env.DATABASE_URL?.trim();
  if (!value) {
    if (full) throw new Error("Full mode requires DATABASE_URL.");
    console.log(
      "Catalog-only mode: 8 films available without credentials. No account or publishing service is claimed.",
    );
    return;
  }
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error("DATABASE_URL is malformed.");
  }
  if (!["postgres:", "postgresql:"].includes(url.protocol))
    throw new Error("Use a PostgreSQL connection URL.");
  if (["localhost", "127.0.0.1", "::1", "[::1]"].includes(url.hostname)) {
    if (process.env.VERCEL === "1" || process.argv.includes("--cloud"))
      throw new Error("A local database address cannot be used by Vercel.");
    console.log(
      "NOTE: local DB verified below; replace it with a hosted pooler URL on Vercel.",
    );
  }
  const p = new Pool({
    connectionString: value,
    max: 1,
    connectionTimeoutMillis: 7000,
    idleTimeoutMillis: 2000,
  });
  try {
    const r = await drizzle(p).execute(
      sql`select count(*)::int as n from unnest(array['athar_actions','athar_follows','athar_stories','athar_comments','athar_upload_intents','koora_users','koora_sessions','koora_highlights','koora_bookmarks','koora_rate_limits','koora_rights_reports']) as x(name) join pg_class c on c.oid=to_regclass('public.'||x.name) where c.relrowsecurity`,
    );
    if (Number(r.rows[0]?.n) !== 11) throw new Error("schema");
  } catch {
    throw new Error(
      "DB preflight failed. Verify the connection, TLS and all 11 RLS-protected tables. See DEPLOY-VERCEL.md.",
    );
  } finally {
    await p.end();
  }
  console.log(
    "OK: PostgreSQL connection and all 11 RLS-protected application tables.",
  );
  const su = process.env.SUPABASE_URL,
    sk = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!su && !sk) {
    if (full)
      throw new Error(
        "Full file-upload mode requires both Supabase Storage credentials.",
      );
    console.log(
      "Link publishing enabled. File uploads on Vercel require private Supabase Storage.",
    );
    return;
  }
  if (!su || !sk)
    throw new Error(
      "Both SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set.",
    );
  const storage = createClient(su, sk, {
    auth: { persistSession: false, autoRefreshToken: false },
  }).storage;
  const { data, error } = await storage.getBucket(
    process.env.SUPABASE_STORAGE_BUCKET || "koora-highlights",
  );
  if (
    error ||
    !data ||
    data.public ||
    Number(data.file_size_limit) !== 25165824 ||
    data.allowed_mime_types?.length !== 2 ||
    !["video/mp4", "video/webm"].every((t) =>
      data.allowed_mime_types.includes(t),
    )
  )
    throw new Error(
      "Storage preflight failed. Configure a private 24 MiB MP4/WebM bucket with scripts/setup-storage.mjs.",
    );
  console.log(
    "OK: private video bucket and server-enforced size/MIME limits. No user files were created.",
  );
}
check().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
