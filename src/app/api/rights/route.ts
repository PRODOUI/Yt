import { db } from "@/db";
import { rightsReports } from "@/db/schema";
import {
  ApiError,
  bodyJson,
  sameOrigin,
  throttle,
  validEmail,
  failure,
} from "@/lib/security";
export async function POST(req: Request) {
  try {
    sameOrigin(req);
    await throttle(req, "rights-report", 5, 60);
    const d = await bodyJson(req);
    const email = String(d.email || "").trim(),
      reference = String(d.reference || "").trim(),
      message = String(d.message || "").trim();
    if (
      !validEmail(email) ||
      reference.length < 3 ||
      reference.length > 2000 ||
      message.length < 15 ||
      message.length > 3000
    )
      throw new ApiError(400, "تحقق من البريد ومرجع الملخص وتفاصيل البلاغ.");
    const [r] = await db
      .insert(rightsReports)
      .values({ email, reference, message })
      .returning({ id: rightsReports.id });
    return Response.json({ id: r.id }, { status: 201 });
  } catch (e) {
    return failure(e);
  }
}
