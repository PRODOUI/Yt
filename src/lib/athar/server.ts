import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { and, eq, desc, sql } from "drizzle-orm";
import { db, databaseConfigured } from "@/db";
import {
  storyPosts,
  storyActions,
  storyComments,
  channelFollows,
  users,
} from "@/db/schema";
import { currentUser, ApiError } from "@/lib/security";
import {
  originals,
  emptyPersonal,
  topics,
  type Story,
  type Era,
  type Topic,
  type Totals,
  type Personal,
  type Submission,
} from "./catalog";
export const validId = (id: string) =>
  /^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i.test(id);
export function asStory(
  row: typeof storyPosts.$inferSelect,
  name: string,
): Story {
  const topic = row.topic as Topic;
  return {
    id: row.id,
    title: row.title,
    shortTitle: row.title,
    description: row.description,
    era: row.era as Era,
    topic,
    location: "حكاية مجتمعية",
    period: "",
    channel: row.ownerId,
    author: name,
    poster: `/history/${row.era === "medieval" ? "andalus" : row.era === "modern" ? "astrolabe" : "chamber"}.webp`,
    video:
      row.sourceType === "file"
        ? `/api/media/${row.id}?library=athar`
        : row.sourceUrl!,
    type: row.sourceType === "file" ? "film" : "youtube",
    duration: 0,
    tags: [topics[topic]],
    chapters: [],
    reference: row.reference,
    referenceName: new URL(row.reference).hostname,
    original: false,
  };
}
export function asSubmission(
  row: typeof storyPosts.$inferSelect,
  name: string,
): Submission {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    era: row.era as Era,
    topic: row.topic as Topic,
    reference: row.reference,
    sourceType: row.sourceType,
    sourceUrl:
      row.sourceType === "file"
        ? `/api/media/${row.id}?library=athar`
        : row.sourceUrl!,
    status: row.status,
    note: row.note || "",
    rights: row.rights,
    owner: name,
    createdAt: row.createdAt.toISOString(),
  };
}
export async function publicStories() {
  if (!databaseConfigured) return originals;
  const rows = await db
    .select({ s: storyPosts, n: users.name })
    .from(storyPosts)
    .innerJoin(users, eq(users.id, storyPosts.ownerId))
    .where(eq(storyPosts.status, "approved"))
    .orderBy(desc(storyPosts.createdAt))
    .limit(250);
  return [...originals, ...rows.map((r) => asStory(r.s, r.n))];
}
export async function findStory(id: string) {
  const original = originals.find((s) => s.id === id);
  if (original) return original;
  if (!databaseConfigured || !validId(id))
    throw new ApiError(404, "الحكاية غير متاحة.");
  const [r] = await db
    .select({ s: storyPosts, n: users.name })
    .from(storyPosts)
    .innerJoin(users, eq(users.id, storyPosts.ownerId))
    .where(and(eq(storyPosts.id, id), eq(storyPosts.status, "approved")))
    .limit(1);
  if (!r) throw new ApiError(404, "الحكاية غير متاحة.");
  return asStory(r.s, r.n);
}
export async function guestActor() {
  const token = (await cookies()).get("athar_reader")?.value;
  return token && /^[0-9a-f]{48}$/.test(token)
    ? "guest:" + createHash("sha256").update(token).digest("hex")
    : null;
}
export async function actor(req?: Request) {
  if (!databaseConfigured) return null;
  const u = await currentUser();
  if (u) return "user:" + u.id;
  const existing = await guestActor();
  if (existing || !req) return existing;
  const token = randomBytes(24).toString("hex");
  (await cookies()).set("athar_reader", token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 180,
    secure:
      process.env.VERCEL === "1" ||
      process.env.COOKIE_SECURE === "true" ||
      new URL(req.url).protocol === "https:" ||
      req.headers.get("x-forwarded-proto") === "https",
  });
  return "guest:" + createHash("sha256").update(token).digest("hex");
}
export async function personal(key: string | null): Promise<Personal> {
  if (!databaseConfigured || !key) return emptyPersonal;
  const [actions, follow] = await Promise.all([
    db.select().from(storyActions).where(eq(storyActions.actor, key)),
    db
      .select({ channel: channelFollows.channel })
      .from(channelFollows)
      .where(eq(channelFollows.actor, key)),
  ]);
  return {
    liked: actions.filter((a) => a.liked).map((a) => a.story),
    saved: actions.filter((a) => a.saved).map((a) => a.story),
    following: follow.map((c) => c.channel),
  };
}
export async function totals(): Promise<Totals> {
  if (!databaseConfigured) return {};
  const [likes, comments] = await Promise.all([
    db
      .select({ story: storyActions.story, n: sql<number>`count(*)::int` })
      .from(storyActions)
      .where(eq(storyActions.liked, true))
      .groupBy(storyActions.story),
    db
      .select({ story: storyComments.story, n: sql<number>`count(*)::int` })
      .from(storyComments)
      .groupBy(storyComments.story),
  ]);
  const t: Totals = {};
  for (const l of likes) t[l.story] = { likes: l.n, comments: 0 };
  for (const c of comments)
    (t[c.story] ||= { likes: 0, comments: 0 }).comments = c.n;
  return t;
}
