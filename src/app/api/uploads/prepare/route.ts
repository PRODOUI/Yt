import {
  ApiError,
  bodyJson,
  sameOrigin,
  requireUser,
  throttle,
  failure,
} from "@/lib/security";
import { prepareUpload } from "@/lib/direct-uploads";
import type { VideoMime } from "@/lib/video-format";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function POST(req: Request) {
  try {
    sameOrigin(req);
    const user = await requireUser();
    await throttle(req, "prepare-private-upload", 8, 60, user.id);
    const d = await bodyJson(req);
    if (d.library !== "athar" && d.library !== "koora")
      throw new ApiError(400, "مكتبة غير صالحة.");
    const prepared = await prepareUpload(
      user.id,
      d.library,
      Number(d.bytes),
      String(d.mime) as VideoMime,
    );
    return Response.json(prepared, {
      headers: {
        "Cache-Control": "private, no-store",
        "Referrer-Policy": "no-referrer",
      },
    });
  } catch (e) {
    return failure(e);
  }
}
