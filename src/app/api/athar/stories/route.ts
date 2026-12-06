import { db } from "@/db";
import { storyPosts, users } from "@/db/schema";
import { eq, desc, and } from "drizzle-orm";
import {
  ApiError,
  failure,
  requireUser,
  sameOrigin,
  throttle,
  boundedBody,
  bodyJson,
} from "@/lib/security";
import { publicStories, asSubmission, validId } from "@/lib/athar/server";
import { eras, topics } from "@/lib/athar/catalog";
import { youtubeId } from "@/lib/types";
import { storeVideo, removeVideo } from "@/lib/storage";
import {
  commitMedia,
  verifyUpload,
  formByteLimit,
  type StoredVideo,
} from "@/lib/direct-uploads";
export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  try {
    const scope = new URL(req.url).searchParams.get("scope");
    if (!scope) return Response.json({ stories: await publicStories() });
    if (scope !== "mine" && scope !== "review")
      throw new ApiError(400, "طلب غير صالح.");
    const u = await requireUser(scope === "review");
    const rows = await db
      .select({ s: storyPosts, name: users.name })
      .from(storyPosts)
      .innerJoin(users, eq(users.id, storyPosts.ownerId))
      .where(scope === "mine" ? eq(storyPosts.ownerId, u.id) : undefined)
      .orderBy(desc(storyPosts.createdAt))
      .limit(250);
    return Response.json(
      { items: rows.map((r) => asSubmission(r.s, r.name)) },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (e) {
    return failure(e);
  }
}
export async function POST(req: Request) {
  let media: StoredVideo | null = null;
  try {
    sameOrigin(req);
    const u = await requireUser();
    await throttle(req, "athar-publish", 8, 60, u.id);
    const ct = req.headers.get("content-type") || "";
    if (!ct.startsWith("multipart/form-data;"))
      throw new ApiError(415, "صيغة الرفع غير صالحة.");
    const body = await boundedBody(req, formByteLimit());
    let form: FormData;
    try {
      form = await new Response(body, {
        headers: { "Content-Type": ct },
      }).formData();
    } catch {
      throw new ApiError(400, "تعذرت قراءة النموذج.");
    }
    const val = (k: string) => String(form.get(k) || "").trim();
    const title = val("title"),
      description = val("description"),
      era = val("era"),
      topic = val("topic"),
      rights = val("rights"),
      reference = val("reference");
    if (
      title.length < 5 ||
      title.length > 120 ||
      description.length < 12 ||
      description.length > 1500 ||
      !Object.hasOwn(eras, era) ||
      !Object.hasOwn(topics, topic)
    )
      throw new ApiError(400, "راجع العنوان والوصف والعصر التاريخي.");
    if (rights.length < 10 || rights.length > 1400 || val("consent") !== "true")
      throw new ApiError(400, "اذكر مصدر الترخيص وأكّد حق النشر.");
    let url: URL;
    try {
      url = new URL(reference);
    } catch {
      throw new ApiError(400, "أدخل رابطاً صالحاً لمرجع الحكاية.");
    }
    if (
      url.protocol !== "https:" ||
      reference.length > 2000 ||
      url.username ||
      url.password
    )
      throw new ApiError(400, "استعمل مرجعاً تاريخياً برابط HTTPS.");
    let sourceType = "file",
      sourceUrl: string | null = null;
    if (val("mode") === "link") {
      const id = youtubeId(val("url"));
      if (!id)
        throw new ApiError(400, "استعمل رابط فيديو YouTube من الناشر الأصلي.");
      sourceType = "youtube";
      sourceUrl = `https://www.youtube.com/watch?v=${id}`;
    } else if (val("mode") === "direct") {
      media = await verifyUpload(val("ticket"), u.id, "athar");
    } else {
      if (val("mode") !== "file")
        throw new ApiError(400, "صيغة إرسال غير صالحة.");
      const f = form.get("file");
      if (!(f instanceof File)) throw new ApiError(400, "اختر ملف فيديو أولاً.");
      media = await storeVideo(f);
    }
    const [s] = await commitMedia(media, u.id, "athar", (tx) =>
      tx
        .insert(storyPosts)
        .values({
          ownerId: u.id,
          title,
          description,
          era,
          topic,
          rights,
          reference,
          sourceType,
          sourceUrl,
          mediaKey: media?.key,
          mediaStore: media?.store,
          mimeType: media?.mime,
          status: "pending",
        })
        .returning({ id: storyPosts.id, status: storyPosts.status }),
    );
    return Response.json(s, { status: 201 });
  } catch (e) {
    if (media && !media.intentId)
      await removeVideo(media.key, media.store).catch(() => {});
    return failure(e);
  }
}
export async function PATCH(req: Request) {
  try {
    sameOrigin(req);
    const u = await requireUser(true),
      d = await bodyJson(req),
      id = String(d.id || ""),
      note = String(d.note || "").trim();
    if (!validId(id) || !["approve", "reject"].includes(String(d.action)))
      throw new ApiError(400, "قرار غير صالح.");
    const yes = d.action === "approve";
    if (yes && d.verified !== true)
      throw new ApiError(400, "تحقق من الحقوق والمرجع أولاً.");
    if (!yes && (note.length < 5 || note.length > 1000))
      throw new ApiError(400, "أوضح سبب الرفض أو إلغاء النشر.");
    const [r] = await db
      .update(storyPosts)
      .set({
        status: yes ? "approved" : "rejected",
        reviewedBy: u.id,
        reviewedAt: new Date(),
        note: note.slice(0, 1000),
      })
      .where(
        yes
          ? and(eq(storyPosts.id, id), eq(storyPosts.status, "pending"))
          : eq(storyPosts.id, id),
      )
      .returning({ id: storyPosts.id });
    if (!r) throw new ApiError(409, "الحكاية غير موجودة أو سبق اعتمادها.");
    return Response.json({ ok: true });
  } catch (e) {
    return failure(e);
  }
}
