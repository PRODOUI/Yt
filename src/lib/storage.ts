import "server-only";
import { createClient } from "@supabase/supabase-js";
import { mkdir, writeFile, unlink } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { ApiError } from "./security";
import { MAX_VIDEO_BYTES, videoMime } from "./video-format";
export const MAX_BYTES = MAX_VIDEO_BYTES;
// Runtime-only private storage must never be traced into a deployment bundle.
export const uploadDir = () =>
  path.resolve(
    /* turbopackIgnore: true */ process.env.UPLOAD_DIR || ".koora-uploads",
  );
export const bucket = () =>
  process.env.SUPABASE_STORAGE_BUCKET || "koora-highlights";
export function supabase() {
  const url = process.env.SUPABASE_URL,
    key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key)
    throw new ApiError(503, "تخزين الفيديو غير مهيأ على الخادم.");
  return createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}
export async function storeVideo(file: File) {
  if (!file.size || file.size > MAX_BYTES)
    throw new ApiError(413, "الحد الأقصى لحجم الفيديو 24 ميغابايت.");
  const b = Buffer.from(await file.arrayBuffer());
  const mime = videoMime(b);
  if (!mime)
    throw new ApiError(415, "الفيديو غير صالح. استخدم ملف MP4 أو WebM حقيقياً.");
  if (
    process.env.VERCEL === "1" ||
    process.env.SUPABASE_URL ||
    process.env.SUPABASE_SERVICE_ROLE_KEY
  )
    throw new ApiError(
      400,
      "يتطلب التخزين السحابي تصريح رفع مباشر. أعد الإرسال من نموذج النشر.",
    );
  const key = randomUUID() + (mime === "video/mp4" ? ".mp4" : ".webm");
  await mkdir(uploadDir(), { recursive: true, mode: 0o700 });
  await writeFile(path.join(/* turbopackIgnore: true */ uploadDir(), key), b, {
    flag: "wx",
    mode: 0o600,
  });
  return { key, mime, store: "local" };
}
export async function removeVideo(key: string, store: string) {
  if (store === "supabase")
    await supabase().storage.from(bucket()).remove([key]);
  else
    await unlink(path.join(/* turbopackIgnore: true */ uploadDir(), key)).catch(
      () => {},
    );
}
