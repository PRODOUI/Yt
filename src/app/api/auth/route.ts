import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import {
  ApiError,
  bodyJson,
  createSession,
  currentUser,
  encodePassword,
  endSession,
  failure,
  sameOrigin,
  throttle,
  validEmail,
  verifyPassword,
} from "@/lib/security";
export const dynamic = "force-dynamic";
export async function GET() {
  try {
    return Response.json(
      { user: await currentUser() },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (e) {
    return failure(e);
  }
}
export async function POST(req: Request) {
  try {
    sameOrigin(req);
    const data = await bodyJson(req);
    if (data.action === "logout") {
      await endSession();
      return Response.json({ ok: true });
    }
    if (data.action !== "register" && data.action !== "login")
      throw new ApiError(400, "طلب غير صالح.");
    await throttle(
      req,
      "auth-" + data.action,
      data.action === "register" ? 6 : 15,
    );
    const email = String(data.email || "")
        .trim()
        .toLowerCase(),
      password = String(data.password || ""),
      name = String(data.name || "").trim();
    if (!validEmail(email) || !password || password.length > 128)
      throw new ApiError(400, "تحقق من البريد الإلكتروني وكلمة المرور.");
    let account;
    if (data.action === "register") {
      if (name.length < 2 || name.length > 60 || password.length < 10)
        throw new ApiError(
          400,
          "أدخل اسماً من حرفين على الأقل وكلمة مرور من 10 أحرف أو أكثر.",
        );
      const [added] = await db
        .insert(users)
        .values({ name, email, passwordHash: await encodePassword(password) })
        .onConflictDoNothing({ target: users.email })
        .returning();
      if (!added)
        throw new ApiError(
          409,
          "يتعذّر إنشاء حساب بهذا البريد. جرّب تسجيل الدخول.",
        );
      account = added;
    } else {
      const [found] = await db
        .select()
        .from(users)
        .where(eq(users.email, email))
        .limit(1);
      const ok = await verifyPassword(
        password,
        found?.passwordHash ||
          "00000000000000000000000000000000:" + "00".repeat(64),
      );
      if (!found || !ok)
        throw new ApiError(401, "البريد الإلكتروني أو كلمة المرور غير صحيحة.");
      account = found;
    }
    await endSession();
    await createSession(account.id, req);
    return Response.json(
      {
        user: {
          id: account.id,
          name: account.name,
          email: account.email,
          role: account.role,
        },
      },
      { status: data.action === "register" ? 201 : 200 },
    );
  } catch (e) {
    return failure(e);
  }
}
