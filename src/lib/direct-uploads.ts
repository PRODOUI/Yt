import "server-only";
import { randomUUID } from "node:crypto";
import { and, eq, gt } from "drizzle-orm";
import { db } from "@/db";
import { uploadIntents } from "@/db/schema";
import { ApiError } from "./security";
import { bucket, supabase } from "./storage";
import {
  MAX_VIDEO_BYTES,
  VIDEO_MIMES,
  videoMime,
  type UploadLibrary,
  type VideoMime,
} from "./video-format";

export type StoredVideo = {
  key: string;
  store: string;
  mime: string;
  intentId?: string;
};
type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];
const cloudConfigured = () =>
  Boolean(process.env.SUPABASE_URL || process.env.SUPABASE_SERVICE_ROLE_KEY);
export const formByteLimit = () =>
  cloudConfigured() || process.env.VERCEL === "1"
    ? 64000
    : MAX_VIDEO_BYTES + 64000;

/** Untrusted clients choose neither paths nor buckets. Bucket-side limits also apply before finalization. */
export async function prepareUpload(
  ownerId: string,
  library: UploadLibrary,
  bytes: number,
  mime: VideoMime,
) {
  if (!Number.isSafeInteger(bytes) || bytes < 12 || bytes > MAX_VIDEO_BYTES)
    throw new ApiError(413, "اختر فيديو لا يتجاوز 24 ميغابايت.");
  if (!VIDEO_MIMES.includes(mime))
    throw new ApiError(415, "الملفات المدعومة هي MP4 وWebM.");
  if (!cloudConfigured()) {
    if (process.env.VERCEL === "1")
      throw new ApiError(
        503,
        "رفع الملفات يتطلب تفعيل التخزين الخاص. يمكنك إرسال رابط الناشر بدلاً من ذلك.",
      );
    return { mode: "local" as const };
  }
  const client = supabase(),
    name = bucket();
  const info = await client.storage.getBucket(name);
  const b = info.data;
  if (
    info.error ||
    !b ||
    b.public ||
    !b.file_size_limit ||
    b.file_size_limit > MAX_VIDEO_BYTES ||
    !b.allowed_mime_types?.includes(mime) ||
    b.allowed_mime_types.some((t) => !VIDEO_MIMES.some((v) => v === t))
  ) {
    throw new ApiError(
      503,
      "تحتاج حاوية الفيديو إلى إعداد الخصوصية وحدود الحجم والأنواع على الخادم.",
    );
  }
  if (bytes > b.file_size_limit)
    throw new ApiError(413, "يتجاوز الفيديو حدّ حجم حاوية التخزين.");
  const objectKey = randomUUID() + (mime === "video/mp4" ? ".mp4" : ".webm");
  const signed = await client.storage
    .from(name)
    .createSignedUploadUrl(objectKey, { upsert: false });
  if (signed.error || !signed.data)
    throw new ApiError(502, "تعذّر تجهيز رابط رفع آمن. حاول مجدداً.");
  const [ticket] = await db
    .insert(uploadIntents)
    .values({
      ownerId,
      library,
      bucketName: name,
      objectKey,
      mimeType: mime,
      bytes,
      expiresAt: new Date(Date.now() + 2 * 60 * 60 * 1000),
    })
    .returning({ id: uploadIntents.id });
  return {
    mode: "direct" as const,
    ticket: ticket.id,
    uploadUrl: signed.data.signedUrl,
  };
}

async function readPrefix(url: string) {
  const res = await fetch(url, {
    headers: { Range: "bytes=0-15" },
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(12000),
  });
  if (!res.ok || !res.body)
    throw new ApiError(502, "تعذّر التحقق من ترويسة الفيديو.");
  // A provider ignoring Range must never cause a whole video to enter function memory.
  const reader = res.body.getReader(),
    head = new Uint8Array(16);
  let offset = 0;
  try {
    while (offset < 16) {
      const { value, done } = await reader.read();
      if (done) break;
      const n = Math.min(16 - offset, value.byteLength);
      head.set(value.subarray(0, n), offset);
      offset += n;
    }
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
  return head.subarray(0, offset);
}

export async function verifyUpload(
  id: string,
  ownerId: string,
  library: UploadLibrary,
): Promise<StoredVideo> {
  if (
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)
  )
    throw new ApiError(400, "تصريح الرفع غير صالح.");
  const [t] = await db
    .select()
    .from(uploadIntents)
    .where(
      and(
        eq(uploadIntents.id, id),
        eq(uploadIntents.ownerId, ownerId),
        eq(uploadIntents.library, library),
        eq(uploadIntents.bucketName, bucket()),
        gt(uploadIntents.expiresAt, new Date()),
      ),
    )
    .limit(1);
  if (!t)
    throw new ApiError(
      409,
      "انتهت صلاحية الرفع أو سبق استخدامه. جدّد الرفع عند الحاجة.",
    );
  const client = supabase();
  const bucketInfo = await client.storage.getBucket(t.bucketName);
  if (bucketInfo.error || bucketInfo.data?.public !== false)
    throw new ApiError(503, "يجب أن تبقى حاوية الفيديو خاصة.");
  const space = client.storage.from(t.bucketName),
    info = await space.info(t.objectKey);
  if (info.error || !info.data)
    throw new ApiError(422, "لم يكتمل رفع الفيديو إلى التخزين بعد.");
  const size = Number(info.data.size ?? info.data.metadata?.size),
    mime = info.data.contentType ?? info.data.metadata?.mimetype;
  if (
    !Number.isSafeInteger(size) ||
    size !== t.bytes ||
    size > MAX_VIDEO_BYTES ||
    mime !== t.mimeType
  )
    throw new ApiError(422, "لا يطابق الملف المرفوع حجمه أو نوعه المعتمد.");
  const signed = await space.createSignedUrl(t.objectKey, 60);
  if (signed.error || !signed.data)
    throw new ApiError(502, "تعذّر فحص الفيديو الخاص.");
  if (videoMime(await readPrefix(signed.data.signedUrl)) !== t.mimeType)
    throw new ApiError(
      415,
      "ترويسة الفيديو غير صالحة. استخدم ملف MP4 أو WebM حقيقياً.",
    );
  return {
    key: t.objectKey,
    store: "supabase",
    mime: t.mimeType,
    intentId: t.id,
  };
}

/** Consume once, atomically. A concurrent or failed finalization cannot publish twice or delete a committed object. */
export function commitMedia<T>(
  media: StoredVideo | null,
  ownerId: string,
  library: UploadLibrary,
  write: (tx: Transaction) => Promise<T>,
) {
  return db.transaction(async (tx) => {
    if (media?.intentId) {
      const consumed = await tx
        .delete(uploadIntents)
        .where(
          and(
            eq(uploadIntents.id, media.intentId),
            eq(uploadIntents.ownerId, ownerId),
            eq(uploadIntents.library, library),
            eq(uploadIntents.objectKey, media.key),
            gt(uploadIntents.expiresAt, new Date()),
          ),
        )
        .returning({ id: uploadIntents.id });
      if (!consumed.length)
        throw new ApiError(409, "سبق استخدام الرفع أو انتهت صلاحيته.");
    }
    return write(tx);
  });
}
