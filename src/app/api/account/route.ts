import { and, eq, desc } from "drizzle-orm";
import { db } from "@/db";
import { bookmarks, highlights } from "@/db/schema";
import {
  ApiError,
  requireUser,
  sameOrigin,
  bodyJson,
  failure,
} from "@/lib/security";
import { present } from "@/lib/highlights";
import { editorial } from "@/lib/catalog";
export const dynamic = "force-dynamic";
export async function GET() {
  try {
    const u = await requireUser();
    const [mine, saved] = await Promise.all([
      db
        .select()
        .from(highlights)
        .where(eq(highlights.ownerId, u.id))
        .orderBy(desc(highlights.createdAt)),
      db
        .select({ id: bookmarks.highlightId })
        .from(bookmarks)
        .where(eq(bookmarks.userId, u.id)),
    ]);
    return Response.json(
      {
        submissions: mine.map((h) => present(h, true)),
        saved: saved.map((s) => s.id),
      },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (e) {
    return failure(e);
  }
}
export async function POST(req: Request) {
  try {
    sameOrigin(req);
    const u = await requireUser();
    const d = await bodyJson(req),
      id = String(d.id || "");
    if (typeof d.saved !== "boolean") throw new ApiError(400, "طلب غير صالح.");
    if (!editorial.some((h) => h.id === id)) {
      if (!/^[\da-f-]{36}$/.test(id))
        throw new ApiError(404, "الملخص غير متاح.");
      const [h] = await db
        .select({ id: highlights.id })
        .from(highlights)
        .where(and(eq(highlights.id, id), eq(highlights.status, "approved")))
        .limit(1);
      if (!h) throw new ApiError(404, "الملخص غير متاح.");
    }
    if (d.saved)
      await db
        .insert(bookmarks)
        .values({ userId: u.id, highlightId: id })
        .onConflictDoNothing();
    else
      await db
        .delete(bookmarks)
        .where(and(eq(bookmarks.userId, u.id), eq(bookmarks.highlightId, id)));
    return Response.json({ saved: d.saved });
  } catch (e) {
    return failure(e);
  }
}
