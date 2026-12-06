import { eq } from "drizzle-orm";
import { db, databaseConfigured } from "@/db";
import { highlights, storyPosts } from "@/db/schema";
import { currentUser, ApiError, failure } from "@/lib/security";
import { supabase, bucket, uploadDir } from "@/lib/storage";
import { stat } from "node:fs/promises";
import { createReadStream } from "node:fs";
import path from "node:path";
import { Readable } from "node:stream";
export const dynamic = "force-dynamic";
export async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    if (!databaseConfigured) throw new ApiError(404, "الفيديو غير متاح.");
    const { id } = await context.params;
    if (!/^[a-f\d-]{36}$/i.test(id))
      throw new ApiError(404, "الفيديو غير متاح.");
    const isHistory = new URL(req.url).searchParams.get("library") === "athar";
    const [h] = isHistory
      ? await db.select().from(storyPosts).where(eq(storyPosts.id, id)).limit(1)
      : await db
          .select()
          .from(highlights)
          .where(eq(highlights.id, id))
          .limit(1);
    if (!h?.mediaKey || !/^[-\da-f]{36}\.(mp4|webm)$/.test(h.mediaKey))
      throw new ApiError(404, "الفيديو غير متاح.");
    if (h.status !== "approved") {
      const u = await currentUser();
      if (!u || (u.role !== "admin" && u.id !== h.ownerId))
        throw new ApiError(404, "الفيديو غير متاح.");
    }
    if (h.mediaStore === "supabase") {
      const { data, error } = await supabase()
        .storage.from(bucket())
        .createSignedUrl(h.mediaKey, 300);
      if (error || !data) throw new ApiError(502, "تعذّر تشغيل الفيديو.");
      return new Response(null, {
        status: 307,
        headers: {
          Location: data.signedUrl,
          "Cache-Control": "private, no-store",
        },
      });
    }
    const file = path.join(/* turbopackIgnore: true */ uploadDir(), h.mediaKey);
    const info = await stat(file);
    const range = req.headers.get("range");
    let start = 0,
      end = info.size - 1;
    const headers: Record<string, string> = {
      "Content-Type": h.mimeType || "video/mp4",
      "Accept-Ranges": "bytes",
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    };
    if (range) {
      const m = /^bytes=(\d*)-(\d*)$/.exec(range);
      if (!m || (!m[1] && !m[2]))
        return new Response(null, {
          status: 416,
          headers: { "Content-Range": `bytes */${info.size}` },
        });
      if (!m[1]) start = Math.max(0, info.size - Number(m[2]));
      else {
        start = Number(m[1]);
        if (m[2]) end = Math.min(end, Number(m[2]));
      }
      if (start > end || start >= info.size || start < 0)
        return new Response(null, {
          status: 416,
          headers: { "Content-Range": `bytes */${info.size}` },
        });
      headers["Content-Range"] = `bytes ${start}-${end}/${info.size}`;
    }
    headers["Content-Length"] = String(end - start + 1);
    return new Response(
      Readable.toWeb(createReadStream(file, { start, end })) as ReadableStream,
      { status: range ? 206 : 200, headers },
    );
  } catch (e) {
    return failure(e);
  }
}
