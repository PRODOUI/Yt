import "server-only";
import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { and, eq, gt, sql } from "drizzle-orm";
import { db, databaseConfigured } from "@/db";
import { users, sessions, limits } from "@/db/schema";
import type { Account } from "./types";
export class ApiError extends Error {
  constructor(
    public code: number,
    message: string,
  ) {
    super(message);
  }
}
export function requireDatabase() {
  if (!databaseConfigured)
    throw new ApiError(
      503,
      "هذه النسخة للمشاهدة فقط. تتاح الحسابات والمشاركة بعد تفعيل قاعدة البيانات.",
    );
}
export function failure(e: unknown) {
  if (!(e instanceof ApiError))
    console.error(
      "KOORA request failed",
      e instanceof Error ? e.name : "Error",
    );
  return Response.json(
    {
      error:
        e instanceof ApiError
          ? e.message
          : "تعذّر إتمام الطلب. حاول مجدداً بعد قليل.",
    },
    {
      status: e instanceof ApiError ? e.code : 500,
      headers: { "Cache-Control": "no-store" },
    },
  );
}
export function sameOrigin(req: Request) {
  const origin = req.headers.get("origin");
  if (
    origin &&
    new URL(origin).host !== new URL(req.url).host &&
    new URL(origin).host !== req.headers.get("host")
  )
    throw new ApiError(403, "الطلب غير مسموح.");
}
const hash = (s: string) => createHash("sha256").update(s).digest("hex");
function derive(password: string, salt: string): Promise<Buffer> {
  return new Promise((resolve, reject) =>
    scrypt(
      password,
      salt,
      64,
      { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 },
      (e, b) => (e ? reject(e) : resolve(b)),
    ),
  );
}
export async function encodePassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${(await derive(password, salt)).toString("hex")}`;
}
export async function verifyPassword(password: string, encoded: string) {
  const [salt, digest] = encoded.split(":");
  const b = await derive(password, salt);
  const d = Buffer.from(digest, "hex");
  return d.length === b.length && timingSafeEqual(d, b);
}
export async function currentUser(): Promise<Account | null> {
  if (!databaseConfigured) return null;
  const token = (await cookies()).get("koora_session")?.value;
  if (!token || token.length !== 64) return null;
  const [row] = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      role: users.role,
    })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(
      and(eq(sessions.hash, hash(token)), gt(sessions.expiresAt, new Date())),
    )
    .limit(1);
  return row ?? null;
}
export async function requireUser(admin = false) {
  requireDatabase();
  const user = await currentUser();
  if (!user) throw new ApiError(401, "سجّل الدخول للمتابعة.");
  if (admin && user.role !== "admin")
    throw new ApiError(403, "هذه المساحة مخصصة للإدارة.");
  return user;
}
export async function createSession(id: string, req: Request) {
  const token = randomBytes(32).toString("hex");
  const maxAge = 60 * 60 * 24 * 30;
  await db.insert(sessions).values({
    hash: hash(token),
    userId: id,
    expiresAt: new Date(Date.now() + maxAge * 1000),
  });
  (await cookies()).set("koora_session", token, {
    httpOnly: true,
    sameSite: "lax",
    secure:
      process.env.VERCEL === "1" ||
      process.env.COOKIE_SECURE === "true" ||
      new URL(req.url).protocol === "https:" ||
      req.headers.get("x-forwarded-proto") === "https",
    path: "/",
    maxAge,
  });
}
export async function endSession() {
  const jar = await cookies();
  const token = jar.get("koora_session")?.value;
  if (token && databaseConfigured)
    await db.delete(sessions).where(eq(sessions.hash, hash(token)));
  jar.delete("koora_session");
}
export async function throttle(
  req: Request,
  action: string,
  max = 12,
  minutes = 15,
  identity?: string,
) {
  requireDatabase();
  const ip =
    identity ||
    req.headers.get("x-real-ip") ||
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "local";
  const key = hash(action + ":" + ip);
  const until = new Date(Date.now() + minutes * 60000);
  const [r] = await db
    .insert(limits)
    .values({ key, until, count: 1 })
    .onConflictDoUpdate({
      target: limits.key,
      set: {
        count: sql`case when ${limits.until} < now() then 1 else ${limits.count} + 1 end`,
        until: sql`case when ${limits.until} < now() then ${until.toISOString()}::timestamptz else ${limits.until} end`,
      },
    })
    .returning({ count: limits.count });
  if (r.count > max)
    throw new ApiError(429, `طلبات كثيرة. حاول مجدداً خلال ${minutes} دقيقة.`);
}
export const validEmail = (s: string) =>
  s.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
// Enforce limits on actual bytes, including requests using chunked transfer.
export async function boundedBody(
  req: Request,
  maximum: number,
): Promise<ArrayBuffer> {
  if (Number(req.headers.get("content-length")) > maximum)
    throw new ApiError(413, "حجم الطلب أكبر من الحد المسموح.");
  const reader = req.body?.getReader();
  if (!reader) throw new ApiError(400, "الطلب فارغ.");
  const parts: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maximum) {
        await reader.cancel();
        throw new ApiError(413, "حجم الطلب أكبر من الحد المسموح.");
      }
      parts.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const result = new Uint8Array(size);
  let cursor = 0;
  for (const part of parts) {
    result.set(part, cursor);
    cursor += part.byteLength;
  }
  return result.buffer;
}
export async function bodyJson(req: Request) {
  const bytes = await boundedBody(req, 20000);
  try {
    const body = JSON.parse(new TextDecoder().decode(bytes));
    if (!body || typeof body !== "object" || Array.isArray(body))
      throw new Error();
    return body as Record<string, unknown>;
  } catch {
    throw new ApiError(400, "بيانات الطلب غير صالحة.");
  }
}
