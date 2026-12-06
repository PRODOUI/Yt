import { db, databaseConfigured } from "@/db";
import { sql } from "drizzle-orm";
export const dynamic = "force-dynamic";
export const runtime = "nodejs";
const reply = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
export async function GET() {
  if (!databaseConfigured)
    return reply({
      ok: true,
      mode: "catalog-only",
      database: "not-configured",
    });
  try {
    const r = await db.execute(
      sql`select count(*)::int as n from unnest(array['koora_users','koora_sessions','koora_highlights','koora_bookmarks','koora_rate_limits','koora_rights_reports','athar_stories','athar_comments','athar_actions','athar_follows','athar_upload_intents']) as t(name) where to_regclass('public.' || name) is not null`,
    );
    if (Number(r.rows[0]?.n) !== 11)
      return reply(
        { ok: false, mode: "full", database: "schema-required" },
        503,
      );
    return reply({ ok: true, mode: "full", database: "ready" });
  } catch {
    return reply({ ok: false, mode: "full", database: "unavailable" }, 503);
  }
}
