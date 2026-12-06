import "dotenv/config";
import { createClient } from "@supabase/supabase-js";
const url = process.env.SUPABASE_URL,
  key = process.env.SUPABASE_SERVICE_ROLE_KEY,
  bucket = process.env.SUPABASE_STORAGE_BUCKET || "koora-highlights";
if (!url || !key)
  throw new Error("Set the server-only Supabase URL and secret first.");
const c = createClient(url, key, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const result = await c.storage.getBucket(bucket);
if (result.data?.public)
  throw new Error(
    "This bucket is public. Select a dedicated PRIVATE bucket; no settings were changed.",
  );
const settings = {
  public: false,
  fileSizeLimit: 24 * 1024 * 1024,
  allowedMimeTypes: ["video/mp4", "video/webm"],
};
if (
  result.error &&
  Number(result.error.status) !== 404 &&
  !/bucket not found/i.test(result.error.message)
)
  throw new Error(
    "Cannot inspect Storage. Check the server key, project URL and network.",
  );
const { error } = result.data
  ? await c.storage.updateBucket(bucket, settings)
  : await c.storage.createBucket(bucket, settings);
if (error)
  throw new Error(
    "Cannot prepare the private video bucket. Check your Storage permissions and limits.",
  );
console.log(
  "Private video bucket ready: max 24 MiB; MP4 and WebM. No public policies created.",
);
