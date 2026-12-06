// Optional maintenance, run on a trusted machine. Dry-run unless --apply is explicit.
import "dotenv/config";
import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { sql } from "drizzle-orm";
import { createClient } from "@supabase/supabase-js";
const apply = process.argv.includes("--apply"),
  name = process.env.SUPABASE_STORAGE_BUCKET || "koora-highlights";
if (
  !process.env.DATABASE_URL ||
  !process.env.SUPABASE_URL ||
  !process.env.SUPABASE_SERVICE_ROLE_KEY
)
  throw new Error(
    "Configure the target database and its matching private Storage project.",
  );
const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 1 }),
  db = drizzle(pool);
try {
  const candidates = await db.execute(
    sql`select id,object_key from athar_upload_intents i where bucket_name=${name} and expires_at < now()-interval '24 hours' and not exists (select 1 from athar_stories s where s.media_key=i.object_key) and not exists (select 1 from koora_highlights h where h.media_key=i.object_key) order by expires_at limit 100`,
  );
  console.log(
    "Expired, unclaimed objects eligible for cleanup:",
    candidates.rows.length,
  );
  if (apply && candidates.rows.length) {
    const c = createClient(
      process.env.SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY,
      { auth: { persistSession: false, autoRefreshToken: false } },
    );
    const b = await c.storage.getBucket(name);
    if (b.error || b.data?.public !== false)
      throw new Error("Refusing cleanup: private bucket not verified.");
    for (const r of candidates.rows) {
      if (!/^[a-f\d-]{36}\.(mp4|webm)$/.test(r.object_key)) continue;
      const { error } = await c.storage.from(name).remove([r.object_key]);
      if (error)
        throw new Error(
          "Storage cleanup interrupted; remaining intents can be retried.",
        );
      await db.execute(
        sql`delete from athar_upload_intents where id=${r.id} and expires_at < now()-interval '24 hours'`,
      );
    }
    console.log(
      "Cleanup completed. Only expired, unreferenced upload intents were processed.",
    );
  } else if (!apply)
    console.log("Dry-run only. Use --apply after checking the target project.");
} finally {
  await pool.end();
}
