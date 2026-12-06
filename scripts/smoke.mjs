// Local acceptance test. Uses unique temporary accounts, then removes only its own records.
import "dotenv/config";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile, unlink } from "node:fs/promises";
import path from "node:path";
import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { sql } from "drizzle-orm";
const base = process.env.TEST_BASE_URL || "http://127.0.0.1:3000";
if (
  process.env.KOORA_TEST !== "1" ||
  !["localhost", "127.0.0.1"].includes(new URL(base).hostname)
)
  throw new Error(
    "Run against a LOCAL test database: KOORA_TEST=1 node scripts/smoke.mjs",
  );
if (process.env.SUPABASE_URL || process.env.SUPABASE_SERVICE_ROLE_KEY)
  throw new Error(
    "Use the isolated local storage configuration for this test.",
  );
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const db = drizzle(pool);
const tag = randomUUID(),
  email = `acceptance-${tag}@example.invalid`,
  password = randomUUID() + "!";
let uid,
  reportId,
  mediaKey,
  cookie = "";
const headers = {
  "Content-Type": "application/json",
  Origin: base,
  "X-Real-Ip": `koora-smoke-${tag}`,
};
const post = (route, data, method = "POST", session = cookie) =>
  fetch(base + route, {
    method,
    headers: { ...headers, Cookie: session },
    body: JSON.stringify(data),
  });
const get = (route, session = "") =>
  fetch(base + route, { headers: { Cookie: session } });
try {
  assert.equal((await get("/api/health")).status, 200);
  const reg = await post("/api/auth", {
    action: "register",
    name: "اختبار القبول",
    email,
    password,
  });
  assert.equal(reg.status, 201);
  uid = (await reg.json()).user.id;
  const setCookie = reg.headers.get("set-cookie");
  assert.ok(setCookie.includes("HttpOnly"));
  cookie = setCookie.split(";")[0];
  assert.equal(
    (await get("/api/auth", cookie).then((r) => r.json())).user.id,
    uid,
  );
  assert.equal((await get("/api/moderation", cookie)).status, 403);
  console.log("PASS: registration, protected session, member/admin separation");
  await post("/api/auth", { action: "logout" });
  assert.equal((await get("/api/account", cookie)).status, 401);
  const login = await post("/api/auth", { action: "login", email, password });
  assert.equal(login.status, 200);
  cookie = login.headers.get("set-cookie").split(";")[0];
  assert.equal(
    (await post("/api/account", { id: "atlas-history", saved: true })).status,
    200,
  );
  assert.ok(
    (await get("/api/account", cookie).then((r) => r.json())).saved.includes(
      "atlas-history",
    ),
  );
  await post("/api/account", { id: "atlas-history", saved: false });
  console.log("PASS: login, logout invalidation, persistent saved highlights");
  const form = () => {
    const d = new FormData();
    for (const [k, v] of Object.entries({
      title: "اختبار ملخص مرخّص",
      description: "Temporary acceptance test only.",
      competitionId: "botola",
      mode: "link",
      url: "https://www.youtube.com/watch?v=op4mGRTAlEY",
      rightsEvidence:
        "Official publisher embed, submitted only for local acceptance testing.",
      rightsAccepted: "true",
    }))
      d.set(k, v);
    return d;
  };
  const submit = (d) =>
    fetch(base + "/api/highlights", {
      method: "POST",
      headers: { Cookie: cookie, Origin: base },
      body: d,
    });
  const sent = await submit(form());
  assert.equal(sent.status, 201);
  const h = await sent.json();
  assert.equal(h.status, "pending");
  assert.ok(
    !(await get("/api/highlights").then((r) => r.json())).highlights.some(
      (c) => c.id === h.id,
    ),
  );
  const bad = form();
  bad.set("rightsAccepted", "false");
  assert.equal((await submit(bad)).status, 400);
  console.log("PASS: rights attestation and unpublished review queue");
  let fileId;
  if (process.env.TEST_VIDEO) {
    const video = await readFile(process.env.TEST_VIDEO),
      f = form();
    f.set("mode", "file");
    f.set(
      "file",
      new Blob([video], { type: "video/mp4" }),
      "licensed-test.mp4",
    );
    const r = await submit(f);
    assert.equal(r.status, 201);
    fileId = (await r.json()).id;
    assert.equal((await get("/api/media/" + fileId)).status, 404);
    const range = await fetch(base + "/api/media/" + fileId, {
      headers: { Cookie: cookie, Range: "bytes=0-31" },
    });
    assert.equal(range.status, 206);
    assert.equal((await range.arrayBuffer()).byteLength, 32);
    mediaKey = (
      await db.execute(
        sql`select media_key from koora_highlights where id=${fileId}`,
      )
    ).rows[0].media_key;
    console.log("PASS: private file upload and authorized range streaming");
  }
  await db.execute(sql`update koora_users set role='admin' where id=${uid}`);
  assert.equal((await get("/api/moderation", cookie)).status, 200);
  assert.equal(
    (
      await post(
        "/api/moderation",
        { id: h.id, action: "approve", confirmed: true },
        "PATCH",
      )
    ).status,
    200,
  );
  assert.ok(
    (await get("/api/highlights").then((r) => r.json())).highlights.some(
      (c) => c.id === h.id,
    ),
  );
  assert.equal(
    (
      await post(
        "/api/moderation",
        {
          id: h.id,
          action: "reject",
          note: "Retired after local acceptance test.",
        },
        "PATCH",
      )
    ).status,
    200,
  );
  assert.ok(
    !(await get("/api/highlights").then((r) => r.json())).highlights.some(
      (c) => c.id === h.id,
    ),
  );
  if (fileId) {
    assert.equal(
      (
        await post(
          "/api/moderation",
          { id: fileId, action: "approve", confirmed: true },
          "PATCH",
        )
      ).status,
      200,
    );
    const r = await fetch(base + "/api/media/" + fileId, {
      headers: { Range: "bytes=0-15" },
    });
    assert.equal(r.status, 206);
    await r.arrayBuffer();
  }
  console.log("PASS: administrator approval, public playback, withdrawal");
  const report = await post("/api/rights", {
    email,
    reference: "KOORA acceptance " + tag,
    message: "Temporary test report for local moderation workflow.",
  });
  assert.equal(report.status, 201);
  reportId = (await report.json()).id;
  assert.equal(
    (
      await post(
        "/api/moderation",
        { id: reportId, action: "resolve" },
        "PATCH",
      )
    ).status,
    200,
  );
  assert.equal((await get("/api/sports?date=not-a-date")).status, 400);
  assert.equal(
    (
      await get("/api/sports?kind=standings&league=botola").then((r) =>
        r.json(),
      )
    ).table.rows.length,
    16,
  );
  console.log("PASS: rights reports, date validation, real standings");
  console.log("All local acceptance tests passed.");
} finally {
  if (reportId)
    await db.execute(
      sql`delete from koora_rights_reports where id=${reportId}`,
    );
  if (uid) {
    await db.execute(sql`delete from koora_highlights where owner_id=${uid}`);
    await db.execute(sql`delete from koora_users where id=${uid}`);
  }
  if (mediaKey)
    await unlink(
      path.join(process.env.UPLOAD_DIR || ".koora-uploads", mediaKey),
    ).catch(() => {});
  await pool.end();
}
