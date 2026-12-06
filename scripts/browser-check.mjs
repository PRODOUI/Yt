// Optional Playwright acceptance test. Run on an isolated local test database only.
import "dotenv/config";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { randomUUID } from "node:crypto";
import { mkdir } from "node:fs/promises";
import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { sql } from "drizzle-orm";
const base = process.env.TEST_BASE_URL || "http://127.0.0.1:3000";
if (
  process.env.KOORA_TEST !== "1" ||
  !["localhost", "127.0.0.1"].includes(new URL(base).hostname)
)
  throw new Error("Local test database required. Set KOORA_TEST=1.");
const { chromium } = createRequire(import.meta.url)(
  process.env.PLAYWRIGHT_MODULE || "playwright",
);
const pool = new Pool({ connectionString: process.env.DATABASE_URL }),
  db = drizzle(pool);
const key = randomUUID(),
  email = `browser-${key}@example.invalid`,
  password = randomUUID(),
  title = `اختبار واجهة المراجعة ${key.slice(0, 8)}`;
const browser = await chromium.launch({
  headless: true,
  args: ["--no-sandbox"],
});
const page = await browser.newPage({
  viewport: { width: 1440, height: 980 },
  deviceScaleFactor: 1,
});
page.setDefaultTimeout(18000);
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
try {
  await mkdir("docs/screenshots", { recursive: true });
  await page.goto(base + "/koora", {
    waitUntil: "networkidle",
    timeout: 60000,
  });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({
    path: "docs/screenshots/desktop.png",
    fullPage: true,
  });
  for (const width of [320, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 844 });
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      ),
      0,
      `overflow at ${width}px`,
    );
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(300);
  await page.screenshot({
    path: "docs/screenshots/mobile.png",
    fullPage: true,
  });
  await page.locator(".mobile-rank-open").click();
  assert.equal(await page.locator("dialog tbody tr").count(), 16);
  await page.keyboard.press("Escape");
  await page.locator(".mobile-toggle").click();
  await page.locator('.mobile-nav a[href="/highlights"]').click();
  await page.waitForURL("**/highlights");
  console.log(
    "PASS browser: mobile navigation, full standings, four viewport widths",
  );
  await page.setViewportSize({ width: 1440, height: 980 });
  await page.goto(base + "/koora", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "مغربية", exact: true }).click();
  assert.ok((await page.locator(".highlight-card").count()) > 0);
  await page.getByRole("button", { name: "الكل", exact: true }).click();
  await page.getByRole("button", { name: "بحث", exact: true }).click();
  await page.locator("dialog input").fill("برشلونة");
  assert.ok((await page.locator("dialog .search-results>button").count()) > 0);
  await page.locator("dialog input").fill("no-such-team-xyz");
  await page.getByText("لم نعثر على نتائج", { exact: true }).waitFor();
  await page.keyboard.press("Escape");
  await page.locator(".mini-match").first().click();
  await page.getByRole("dialog", { name: "بطاقة المباراة" }).waitFor();
  await page.keyboard.press("Escape");
  await page.locator(".league-select select").selectOption("laliga");
  await page.locator(".table-all:not(:disabled)").click();
  assert.equal(await page.locator("dialog tbody tr").count(), 20);
  await page.keyboard.press("Escape");
  console.log(
    "PASS browser: filters, search and empty search, match details, table selection",
  );
  await page.locator(".login-trigger").click();
  await page.getByRole("button", { name: "حساب جديد", exact: true }).click();
  await page.locator("dialog input[name=name]").fill("عضو الاختبار");
  await page.locator("dialog input[name=email]").fill(email);
  await page.locator("dialog input[name=password]").fill(password);
  await page.getByRole("button", { name: "إنشاء حساب", exact: true }).click();
  await page.waitForFunction(() =>
    document
      .querySelector(".login-trigger")
      ?.textContent.includes("عضو الاختبار"),
  );
  await page.locator(".upload-trigger").click();
  await page.locator("dialog input[name=title]").fill(title);
  await page
    .locator("dialog input[name=url]")
    .fill("https://www.youtube.com/watch?v=op4mGRTAlEY");
  await page
    .locator("dialog textarea[name=rightsEvidence]")
    .fill("رابط القناة الرسمية. اختبار محلي لدورة المراجعة فقط.");
  await page.locator("dialog input[type=checkbox]").check();
  await page
    .getByRole("button", { name: "إرسال للمراجعة", exact: true })
    .click();
  await page
    .getByText("وصل ملخصك إلى فريق المراجعة", { exact: true })
    .waitFor();
  await page.getByRole("button", { name: "متابعة مشاركاتي" }).click();
  await page.locator(".review-status.pending").waitFor();
  await page.keyboard.press("Escape");
  console.log(
    "PASS browser: sign up, submit licensed link, pending account status",
  );
  await db.execute(
    sql`update koora_users set role='admin' where email=${email}`,
  );
  await page.reload({ waitUntil: "networkidle" });
  await page.locator(".login-trigger").click();
  await page
    .locator("dialog .account-tabs")
    .getByRole("button", { name: "الإدارة", exact: true })
    .click();
  const review = page.locator(".review-box").filter({ hasText: title });
  await review.getByRole("button", { name: "اتخاذ قرار" }).click();
  await review.locator("input[type=checkbox]").check();
  await review.getByRole("button", { name: "الموافقة والنشر" }).click();
  await review.waitFor({ state: "detached" });
  await page.keyboard.press("Escape");
  await page.locator(".card-title").filter({ hasText: title }).waitFor();
  await page.locator(".hero-save").click();
  await page.locator(".hero-save.is-saved").waitFor();
  await page.locator(".login-trigger").click();
  await page
    .locator("dialog .account-tabs")
    .getByRole("button", { name: /المحفوظات/ })
    .click();
  await page.locator("dialog .member-list .list-title").waitFor();
  await page
    .locator("dialog")
    .getByRole("button", { name: "خروج", exact: true })
    .click();
  await page.waitForFunction(() =>
    document
      .querySelector(".login-trigger")
      ?.textContent.includes("تسجيل الدخول"),
  );
  console.log(
    "PASS browser: approve and publish, save to library, account bookmarks, logout",
  );
  await page.goto(base + "/competitions", { waitUntil: "networkidle" });
  assert.ok((await page.locator(".competition-card").count()) > 40);
  await page.locator(".competition-toolbar input").fill("كأس العرش");
  await page.locator(".competition-card").first().click();
  await page.getByRole("link", { name: "مباريات البطولة" }).click();
  await page.waitForURL("**/matches?league=throne");
  await page.getByRole("button", { name: "الأرشيف", exact: true }).click();
  await page.locator(".fixture-controls select").selectOption("");
  assert.equal(await page.locator(".fixture-row").count(), 5);
  await page.goto(base + "/highlights?watch=atlas-history", {
    waitUntil: "domcontentloaded",
  });
  await page.locator('iframe[src*="youtube-nocookie.com"]').waitFor();
  await page.keyboard.press("Escape");
  assert.deepEqual(errors, []);
  console.log(
    "PASS browser: competitions, match archive, shared official player, no runtime errors",
  );
} finally {
  await db.execute(
    sql`delete from koora_highlights where owner_id in (select id from koora_users where email=${email})`,
  );
  await db.execute(sql`delete from koora_users where email=${email}`);
  await browser.close();
  await pool.end();
}
