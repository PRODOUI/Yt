import { and, eq, desc, sql } from "drizzle-orm";
import { db, databaseConfigured } from "@/db";
import {
  storyActions,
  storyComments,
  channelFollows,
  users,
} from "@/db/schema";
import {
  ApiError,
  bodyJson,
  sameOrigin,
  currentUser,
  requireUser,
  requireDatabase,
  throttle,
  failure,
} from "@/lib/security";
import {
  actor,
  guestActor,
  personal,
  findStory,
  totals,
  validId,
} from "@/lib/athar/server";
import { channels } from "@/lib/athar/catalog";
export const dynamic = "force-dynamic";
const response = (v: unknown, status = 200) =>
  Response.json(v, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
export async function GET(req: Request) {
  try {
    const id = new URL(req.url).searchParams.get("comments");
    if (id) {
      await findStory(id);
      if (!databaseConfigured) return response({ comments: [] });
      const u = await currentUser();
      const cs = await db
        .select({
          id: storyComments.id,
          name: users.name,
          body: storyComments.body,
          createdAt: storyComments.createdAt,
          uid: storyComments.userId,
        })
        .from(storyComments)
        .innerJoin(users, eq(users.id, storyComments.userId))
        .where(eq(storyComments.story, id))
        .orderBy(desc(storyComments.createdAt))
        .limit(100);
      return response({
        comments: cs.map(({ uid, ...c }) => ({
          ...c,
          mine: u?.id === uid || u?.role === "admin",
        })),
      });
    }
    return response({
      personal: await personal(await actor()),
      totals: await totals(),
    });
  } catch (e) {
    return failure(e);
  }
}
export async function POST(req: Request) {
  try {
    sameOrigin(req);
    requireDatabase();
    const d = await bodyJson(req),
      kind = d.action,
      id = String(d.id || "");
    const key = await actor(req);
    if (!key) throw new ApiError(400, "تعذّر إنشاء الجلسة.");
    if (kind === "merge") {
      const u = await requireUser(),
        g = await guestActor();
      if (g) {
        const dest = "user:" + u.id;
        await db.transaction(async (tx) => {
          const [as, fs] = await Promise.all([
            tx.select().from(storyActions).where(eq(storyActions.actor, g)),
            tx.select().from(channelFollows).where(eq(channelFollows.actor, g)),
          ]);
          for (const a of as)
            await tx
              .insert(storyActions)
              .values({ ...a, actor: dest })
              .onConflictDoUpdate({
                target: [storyActions.actor, storyActions.story],
                set: {
                  liked: sql`${storyActions.liked} or excluded.liked`,
                  saved: sql`${storyActions.saved} or excluded.saved`,
                },
              });
          for (const f of fs)
            await tx
              .insert(channelFollows)
              .values({ ...f, actor: dest })
              .onConflictDoNothing();
          await tx.delete(storyActions).where(eq(storyActions.actor, g));
          await tx.delete(channelFollows).where(eq(channelFollows.actor, g));
        });
      }
      return response({
        personal: await personal(key),
        totals: await totals(),
      });
    }
    if (kind === "comment") {
      const u = await requireUser();
      await findStory(id);
      await throttle(req, "athar-comment", 12, 10, u.id);
      const body = String(d.text || "").trim();
      if (body.length < 2 || body.length > 600)
        throw new ApiError(400, "اكتب تعليقاً من حرفين إلى 600 حرف.");
      const [c] = await db
        .insert(storyComments)
        .values({ story: id, userId: u.id, body })
        .returning();
      return response(
        {
          comment: {
            id: c.id,
            body: c.body,
            name: u.name,
            createdAt: c.createdAt.toISOString(),
            mine: true,
          },
        },
        201,
      );
    }
    if (kind === "delete-comment") {
      const u = await requireUser();
      if (!validId(id)) throw new ApiError(400, "تعليق غير صالح.");
      await db
        .delete(storyComments)
        .where(
          u.role === "admin"
            ? eq(storyComments.id, id)
            : and(eq(storyComments.id, id), eq(storyComments.userId, u.id)),
        );
      return response({ ok: true });
    }
    if (typeof d.value !== "boolean") throw new ApiError(400, "طلب غير صالح.");
    await throttle(req, "athar-reactions", 100, 5);
    if (kind === "follow") {
      if (!channels.some((c) => c.id === id)) {
        if (!validId(id)) throw new ApiError(404, "الراوي غير موجود.");
        const [found] = await db
          .select({ id: users.id })
          .from(users)
          .where(eq(users.id, id))
          .limit(1);
        if (!found) throw new ApiError(404, "الراوي غير موجود.");
      }
      if (d.value)
        await db
          .insert(channelFollows)
          .values({ actor: key, channel: id })
          .onConflictDoNothing();
      else
        await db
          .delete(channelFollows)
          .where(
            and(eq(channelFollows.actor, key), eq(channelFollows.channel, id)),
          );
    } else if (kind === "like" || kind === "save") {
      await findStory(id);
      const field = kind === "like" ? "liked" : "saved";
      await db
        .insert(storyActions)
        .values({ actor: key, story: id, [field]: d.value })
        .onConflictDoUpdate({
          target: [storyActions.actor, storyActions.story],
          set: { [field]: d.value },
        });
    } else throw new ApiError(400, "إجراء غير صالح.");
    return response({ personal: await personal(key), totals: await totals() });
  } catch (e) {
    return failure(e);
  }
}
