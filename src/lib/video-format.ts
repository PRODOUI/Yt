export const MAX_VIDEO_BYTES = 24 * 1024 * 1024;
export const VIDEO_MIMES = ["video/mp4", "video/webm"] as const;
export type VideoMime = (typeof VIDEO_MIMES)[number];
export type UploadLibrary = "athar" | "koora";
export function videoMime(bytes: Uint8Array): VideoMime | null {
  if (bytes.length < 12) return null;
  if (
    bytes[4] === 102 &&
    bytes[5] === 116 &&
    bytes[6] === 121 &&
    bytes[7] === 112
  )
    return "video/mp4";
  if (
    bytes[0] === 0x1a &&
    bytes[1] === 0x45 &&
    bytes[2] === 0xdf &&
    bytes[3] === 0xa3
  )
    return "video/webm";
  return null;
}
