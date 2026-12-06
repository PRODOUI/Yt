"use client";
import { MAX_VIDEO_BYTES, videoMime, type UploadLibrary } from "./video-format";

type Prepare =
  { mode: "local" } | { mode: "direct"; ticket: string; uploadUrl: string };
/** The only storage capability sent to the browser is a short-lived URL for one new object. */
export async function attachVideo(
  form: FormData,
  file: File,
  library: UploadLibrary,
  onStage?: (s: string) => void,
) {
  if (!file.size || file.size > MAX_VIDEO_BYTES)
    throw new Error("الحد الأقصى لحجم الفيديو 24 ميغابايت.");
  const mime = videoMime(new Uint8Array(await file.slice(0, 16).arrayBuffer()));
  if (!mime) throw new Error("اختر ملف فيديو MP4 أو WebM صالحاً.");
  onStage?.("تجهيز الرفع…");
  const result = await fetch("/api/uploads/prepare", {
    method: "POST",
    credentials: "same-origin",
    cache: "no-store",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ library, bytes: file.size, mime }),
  });
  if (!result.ok) {
    const d = await result.json().catch(() => ({}));
    throw new Error(d.error || "تعذّر تجهيز الرفع.");
  }
  const p: Prepare = await result.json();
  if (p.mode === "local") {
    form.set("mode", "file");
    form.set("file", file);
    return;
  }
  onStage?.("رفع الفيديو إلى التخزين الخاص…");
  const uploaded = await fetch(p.uploadUrl, {
    method: "PUT",
    credentials: "omit",
    referrerPolicy: "no-referrer",
    redirect: "error",
    headers: { "Content-Type": mime, "x-upsert": "false" },
    body: file,
    signal: AbortSignal.timeout(10 * 60 * 1000),
  });
  if (!uploaded.ok)
    throw new Error(
      "لم يكتمل رفع الفيديو. تحقق من الاتصال ومن مساحة التخزين ثم أعد المحاولة.",
    );
  // No video bytes, tokens, storage paths, or service keys in the request to Vercel.
  form.delete("file");
  form.set("mode", "direct");
  form.set("ticket", p.ticket);
  onStage?.("التحقق وإرسال المشاركة للمراجعة…");
}
