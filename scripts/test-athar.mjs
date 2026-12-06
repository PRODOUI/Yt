// Run only against your isolated local test DB. This tests real media, UI, API and storage.
import "dotenv/config";
import { createRequire } from "node:module";
import { randomUUID, createHash } from "node:crypto";
import { unlink, mkdir } from "node:fs/promises";
import path from "node:path";
import assert from "node:assert/strict";
import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { sql } from "drizzle-orm";
const base = process.env.TEST_BASE_URL || "http://127.0.0.1:3000";
if (
  process.env.ATHAR_TEST !== "1" ||
  !["localhost", "127.0.0.1"].includes(new URL(base).hostname) ||
  process.env.SUPABASE_URL ||
  process.env.SUPABASE_SERVICE_ROLE_KEY
)
  throw new Error(
    "Local test DB only. Set ATHAR_TEST=1 and use local file storage.",
  );
const { chromium } = createRequire(import.meta.url)(
  process.env.PLAYWRIGHT_MODULE || "playwright",
);
const pool = new Pool({ connectionString: process.env.DATABASE_URL }),
  db = drizzle(pool),
  tag = randomUUID(),
  email = `athar-test-${tag}@example.invalid`,
  password = randomUUID(),
  title = `حكاية اختبار النشر ${tag.slice(0, 8)}`;
const browser = await chromium.launch({ args: ["--no-sandbox"] });
const ctx = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    extraHTTPHeaders: { "X-Real-IP": "athar-test-" + tag },
  }),
  page = await ctx.newPage();
page.setDefaultTimeout(15000);
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
let actorKey, guestKey, uploadKey, storyId;
const call = async (url, method = "GET", data) =>
  page.evaluate(
    async ({ url, method, data }) => {
      const r = await fetch(url, {
        method,
        headers: data ? { "Content-Type": "application/json" } : {},
        body: data ? JSON.stringify(data) : undefined,
      });
      return { status: r.status, data: await r.json() };
    },
    { url, method, data },
  );
try {
  await page.goto(base, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  assert.match(await page.title(), /أثَر/);
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 860 });
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      ),
      0,
      "overflow at " + width,
    );
  }
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.locator(".ath-big-play").click();
  await page.waitForFunction(
    () => document.querySelector("video")?.currentTime > 0.5,
  );
  assert.equal(await page.locator("video").evaluate((v) => v.duration), 36);
  await page.locator(".ath-video-hit").click();
  await page.locator('.ath-glass-icon[aria-label="تشغيل الصوت"]').click();
  await page.keyboard.press("ArrowDown");
  await page.waitForURL("**/?v=rome");
  assert.equal(await page.locator("video").evaluate((v) => v.muted), false);
  await page.waitForTimeout(700);
  await page.locator(".ath-video-hit").evaluate((target) => {
    const start = new Touch({
      identifier: 1,
      target,
      clientX: 180,
      clientY: 440,
    });
    const end = new Touch({
      identifier: 1,
      target,
      clientX: 183,
      clientY: 250,
    });
    target.dispatchEvent(
      new TouchEvent("touchstart", {
        bubbles: true,
        touches: [start],
        changedTouches: [start],
      }),
    );
    target.dispatchEvent(
      new TouchEvent("touchend", {
        bubbles: true,
        touches: [],
        changedTouches: [end],
      }),
    );
  });
  await page.waitForURL("**/?v=andalus");
  await page.goto(base + "/?v=mask", { waitUntil: "networkidle" });
  await page
    .getByRole("button", { name: "إعجاب بالحكاية", exact: true })
    .click();
  await page
    .getByRole("button", { name: "إلغاء الإعجاب", exact: true })
    .waitFor();
  await page.getByRole("button", { name: "حفظ الحكاية", exact: true }).click();
  await page
    .getByRole("button", { name: "إزالة من المحفوظات", exact: true })
    .waitFor();
  await page.locator(".ath-follow").click();
  await page.locator(".ath-follow.on").waitFor();
  const token = (await ctx.cookies()).find(
    (c) => c.name === "athar_reader",
  )?.value;
  guestKey = token
    ? "guest:" + createHash("sha256").update(token).digest("hex")
    : null;
  await page.reload({ waitUntil: "networkidle" });
  assert.ok(
    (await call("/api/athar/community")).data.personal.saved.includes("mask"),
  );
  console.log(
    "PASS: playable local film, persistent sound, keyboard/swipe navigation, anonymous likes/saves/follows, responsive widths.",
  );
  await page.getByRole("button", { name: "التعليقات", exact: true }).click();
  await page
    .getByRole("button", { name: "سجّل الدخول للمشاركة", exact: true })
    .click();
  await page.getByRole("button", { name: "حساب جديد", exact: true }).click();
  await page.locator("dialog [name=name]").fill("راوي الاختبار");
  await page.locator("dialog [name=email]").fill(email);
  await page.locator("dialog [name=password]").fill(password);
  await page.getByRole("button", { name: "إنشاء حساب", exact: true }).click();
  await page.getByRole("dialog", { name: "نقاش الحكاية" }).waitFor();
  const me = (await call("/api/auth")).data.user;
  actorKey = "user:" + me.id;
  await page.locator("dialog textarea").fill("معلومة قيّمة عن وادي الملوك.");
  await page.getByRole("button", { name: "نشر التعليق", exact: true }).click();
  await page
    .locator(".ath-comments article")
    .filter({ hasText: "معلومة قيّمة" })
    .waitFor();
  await page.getByRole("button", { name: "حذف التعليق", exact: true }).click();
  await page.locator(".ath-no-comments").waitFor();
  await page.keyboard.press("Escape");
  assert.ok(
    (await call("/api/athar/community")).data.personal.liked.includes("mask"),
  );
  assert.equal((await call("/api/athar/stories?scope=review")).status, 403);
  await page
    .locator(".ath-side-nav")
    .getByRole("button", { name: /المحفوظات/ })
    .click();
  assert.equal(await page.locator(".ath-story-card").count(), 1);
  await page.locator(".ath-search input").fill("الحمراء");
  await page.locator(".ath-story-card").first().waitFor();
  assert.equal(await page.locator(".ath-story-card").count(), 1);
  await page.locator(".ath-search input").fill("no such history xyz");
  await page.getByText("لا توجد حكايات مطابقة", { exact: true }).waitFor();
  await page
    .locator(".ath-side-nav")
    .getByRole("button", { name: "لك", exact: true })
    .click();
  await page
    .getByRole("button", { name: "مشاركة الحكاية", exact: true })
    .click();
  assert.match(await page.locator(".ath-url").inputValue(), /\?v=mask$/);
  await page.keyboard.press("Escape");
  console.log(
    "PASS: register, merge guest collections, add/remove comment, protected review queue, search and share.",
  );
  await page.locator(".ath-upload").click();
  const d = page.locator("dialog");
  await d
    .locator("input[type=file]")
    .setInputFiles("public/history/films/rome.mp4");
  await d.locator("[name=title]").fill(title);
  await d
    .locator("[name=description]")
    .fill("فيديو أصلي لاختبار دورة المراجعة المحلية، وليس للنشر الفعلي.");
  await d
    .locator("[name=reference]")
    .fill("https://colosseo.it/en/area/the-colosseum/");
  await d
    .locator("[name=rights]")
    .fill("ملف أصلي من مكتبة أثر، اختبار قبول محلي.");
  await d.locator("[name=consent]").check();
  await d.getByRole("button", { name: "إرسال للمراجعة", exact: true }).click();
  await d.getByText("حكايتك وصلت إلى التحرير", { exact: true }).waitFor();
  await d.getByRole("button", { name: "متابعة مشاركاتي" }).click();
  await d.locator(".ath-status.pending").waitFor();
  const mine = (await call("/api/athar/stories?scope=mine")).data.items[0];
  storyId = mine.id;
  const src = mine.sourceUrl;
  assert.equal((await fetch(base + src)).status, 404);
  assert.ok(
    !(
      await fetch(base + "/api/athar/stories").then((r) => r.json())
    ).stories.some((s) => s.id === storyId),
  );
  const ownerStatus = await page.evaluate(
    async (url) =>
      (await fetch(url, { headers: { Range: "bytes=0-15" } })).status,
    src,
  );
  assert.equal(ownerStatus, 206);
  uploadKey = (
    await db.execute(
      sql`select media_key from athar_stories where id=${storyId}`,
    )
  ).rows[0].media_key;
  await db.execute(sql`update koora_users set role='admin' where id=${me.id}`);
  await page.reload({ waitUntil: "networkidle" });
  await page.locator(".ath-login").click();
  await d.getByRole("button", { name: "مراجعة الإدارة", exact: true }).click();
  const row = d.locator(".ath-submissions>article").filter({ hasText: title });
  await row.getByRole("button", { name: "معاينة", exact: true }).click();
  await row.locator("input[type=checkbox]").check();
  await row.getByRole("button", { name: "موافقة ونشر", exact: true }).click();
  await row.locator(".ath-status.approved").waitFor();
  let media = await fetch(base + src, { headers: { Range: "bytes=0-31" } });
  assert.equal(media.status, 206);
  assert.equal((await media.arrayBuffer()).byteLength, 32);
  assert.ok(
    (
      await fetch(base + "/api/athar/stories").then((r) => r.json())
    ).stories.some((s) => s.id === storyId),
  );
  await row.getByRole("button", { name: "معاينة", exact: true }).click();
  await row
    .locator("input:not([type=checkbox])")
    .fill("انتهى اختبار القبول المحلي.");
  await row.getByRole("button", { name: "سحب النشر", exact: true }).click();
  await row.locator(".ath-status.rejected").waitFor();
  assert.equal((await fetch(base + src)).status, 404);
  await d.getByRole("button", { name: "خروج", exact: true }).click();
  await page.locator("dialog").waitFor({ state: "detached" });
  assert.equal((await call("/api/athar/stories?scope=mine")).status, 401);
  console.log(
    "PASS: licensed upload, private draft access, range streaming, administrator approval, public publication, withdrawal and logout.",
  );
  assert.deepEqual(errors, []);
} finally {
  const user = (
    await db.execute(sql`select id from koora_users where email=${email}`)
  ).rows[0];
  if (user) {
    const rows = (
      await db.execute(
        sql`select media_key from athar_stories where owner_id=${user.id}`,
      )
    ).rows;
    await db.execute(sql`delete from athar_stories where owner_id=${user.id}`);
    await db.execute(sql`delete from koora_users where id=${user.id}`);
    for (const r of rows)
      if (r.media_key)
        await unlink(
          path.join(process.env.UPLOAD_DIR || ".koora-uploads", r.media_key),
        ).catch(() => {});
  }
  for (const a of [actorKey, guestKey].filter(Boolean)) {
    await db.execute(sql`delete from athar_actions where actor=${a}`);
    await db.execute(sql`delete from athar_follows where actor=${a}`);
  }
  await pool.end();
  await browser.close();
}
