import { eq, desc, and } from "drizzle-orm";
import { db } from "@/db";
import { highlights, users, rightsReports } from "@/db/schema";
import {
  ApiError,
  requireUser,
  sameOrigin,
  bodyJson,
  failure,
} from "@/lib/security";
import { present } from "@/lib/highlights";
export const dynamic = "force-dynamic";
export async function GET() {
  try {
    await requireUser(true);
    const [items, reports] = await Promise.all([
      db
        .select({ h: highlights, owner: users.name })
        .from(highlights)
        .innerJoin(users, eq(highlights.ownerId, users.id))
        .orderBy(desc(highlights.createdAt)),
      db
        .select()
        .from(rightsReports)
        .where(eq(rightsReports.resolved, false))
        .orderBy(desc(rightsReports.createdAt)),
    ]);
    return Response.json(
      {
        items: items.map(({ h, owner }) => ({
          ...present(h, true),
          ownerName: owner,
        })),
        reports,
      },
      { headers: { "Cache-Control": "private,no-store" } },
    );
  } catch (e) {
    return failure(e);
  }
}
export async function PATCH(req: Request) {
  try {
    sameOrigin(req);
    const u = await requireUser(true),
      d = await bodyJson(req),
      id = String(d.id || "");
    if (!/^[a-f\d-]{36}$/i.test(id)) throw new ApiError(400, "معرّف غير صالح.");
    if (d.action === "resolve") {
      await db
        .update(rightsReports)
        .set({ resolved: true })
        .where(eq(rightsReports.id, id));
      return Response.json({ ok: true });
    }
    const note = String(d.note || "").trim();
    if (d.action !== "approve" && d.action !== "reject")
      throw new ApiError(400, "قرار غير صالح.");
    if (d.action === "reject" && (note.length < 5 || note.length > 1000))
      throw new ApiError(400, "بيّن سبب الرفض أو إلغاء النشر (5 إلى 1000 حرف).");
    if (d.action === "approve" && d.confirmed !== true)
      throw new ApiError(400, "أكّد التحقق من ترخيص النشر.");
    const [updated] = await db
      .update(highlights)
      .set({
        status: d.action === "approve" ? "approved" : "rejected",
        reviewedBy: u.id,
        reviewedAt: new Date(),
        reviewNote: note.slice(0, 1000),
      })
      .where(
        d.action === "approve"
          ? and(eq(highlights.id, id), eq(highlights.status, "pending"))
          : eq(highlights.id, id),
      )
      .returning({ id: highlights.id });
    if (!updated)
      throw new ApiError(409, "الملخص غير موجود أو سبق اتخاذ قرار بشأنه.");
    return Response.json({ ok: true });
  } catch (e) {
    return failure(e);
  }
}
