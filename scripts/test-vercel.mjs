// Local integration test: real Next production build + isolated PostgreSQL + a Storage protocol fixture.
// Does NOT use a Vercel account or a real Supabase project, and never deploys externally.
import { fork } from "node:child_process";
import { once } from "node:events";
import { createServer } from "node:http";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { sql } from "drizzle-orm";
import "dotenv/config";

if (process.argv[2] === "serve" && process.send) {
  const { default: next } = await import("next");
  const app = next({ dev: false, dir: process.cwd(), hostname: "127.0.0.1" });
  await app.prepare();
  const server = createServer(app.getRequestHandler());
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  process.send({ port: server.address().port });
  process.on("disconnect", () => {
    server.closeAllConnections();
    server.close();
    process.exit(0);
  });
} else {
  if (process.env.ATHAR_TEST !== "1")
    throw new Error(
      "Set ATHAR_TEST=1 and use a local PostgreSQL test instance.",
    );
  const url = new URL(process.env.DATABASE_URL || "postgresql://localhost/");
  if (!["127.0.0.1", "localhost"].includes(url.hostname))
    throw new Error("Refusing non-local database.");
  const children = [],
    id = "athar_vercel_test_" + randomUUID().replaceAll("-", ""),
    ownerPool = new Pool({ connectionString: url.href, max: 1 }),
    owner = drizzle(ownerPool);
  let created = false,
    testPool,
    fixture;
  async function appServer(env) {
    const child = fork(fileURLToPath(import.meta.url), ["serve"], {
      cwd: process.cwd(),
      env: {
        ...process.env,
        VERCEL: "1",
        NODE_ENV: "production",
        SUPABASE_URL: "",
        SUPABASE_SERVICE_ROLE_KEY: "",
        DATABASE_URL: "",
        DIRECT_DATABASE_URL: "",
        ...env,
      },
      stdio: ["ignore", "ignore", "ignore", "ipc"],
    });
    children.push(child);
    const port = await new Promise((resolve, reject) => {
      const t = setTimeout(
        () =>
          reject(
            new Error(
              "Test application startup timeout. Build the production app first.",
            ),
          ),
        30000,
      );
      child.once("message", (m) => {
        clearTimeout(t);
        resolve(m.port);
      });
      child.once("exit", (code) => {
        clearTimeout(t);
        reject(new Error("Test server exited: " + code));
      });
    });
    return "http://127.0.0.1:" + port;
  }
  const jpost = (base, route, body, cookie = "") =>
    fetch(base + route, {
      method: "POST",
      headers: {
        Origin: base,
        "Content-Type": "application/json",
        Cookie: cookie,
      },
      body: JSON.stringify(body),
    });
  try {
    const catalog = await appServer({});
    const health = await fetch(catalog + "/api/health").then((r) => r.json());
    assert.equal(health.mode, "catalog-only");
    assert.equal(
      (await fetch(catalog + "/api/athar/stories").then((r) => r.json()))
        .stories.length,
      8,
    );
    const html = await fetch(catalog).then((r) => r.text());
    assert.ok(html.includes("أسرار القناع الذهبي"));
    assert.ok(html.includes("ath-cinema"));
    assert.equal(
      (
        await jpost(catalog, "/api/auth", {
          action: "register",
          email: "catalog@example.invalid",
          password: "read-only-check",
          name: "اختبار",
        })
      ).status,
      503,
    );
    assert.equal(
      (
        await jpost(catalog, "/api/athar/community", {
          action: "save",
          id: "mask",
          value: true,
        })
      ).status,
      503,
    );
    assert.equal(
      (
        await fetch(catalog + "/history/films/mask.mp4", {
          headers: { Range: "bytes=0-15" },
        })
      ).status,
      206,
    );
    console.log(
      "PASS: no-secret deployment serves the real page and all 8 films, with explicit read-only behavior.",
    );
    await owner.execute(sql`create database ${sql.identifier(id)}`);
    created = true;
    url.pathname = "/" + id;
    testPool = new Pool({ connectionString: url.href, max: 2 });
    const db = drizzle(testPool),
      bootstrap = await readFile("supabase/SETUP.sql", "utf8");
    await db.execute(sql.raw(bootstrap));
    await db.execute(sql.raw(bootstrap));
    await migrate(db, { migrationsFolder: "./drizzle" });
    const journal = await db.execute(
      sql`select count(*)::int as n from drizzle.__drizzle_migrations`,
    );
    assert.equal(journal.rows[0].n, 2);
    console.log(
      "PASS: fresh SQL Editor installer, repeated install, and Drizzle migration journal agree.",
    );
    const storageKey = randomUUID(),
      bucket = "athar-ci",
      uploadTokens = new Map(),
      readTokens = new Map(),
      files = new Map();
    const json = (res, status, data) => {
      res.writeHead(status, { "Content-Type": "application/json" });
      res.end(JSON.stringify(data));
    };
    fixture = createServer(async (req, res) => {
      try {
        const u = new URL(req.url, "http://127.0.0.1"),
          path = u.pathname.replace(/^\/storage\/v1/, ""),
          key = path.split("/").pop(),
          token = u.searchParams.get("token");
        if (path.startsWith("/object/upload/sign/") && req.method === "PUT") {
          if (
            !token ||
            uploadTokens.get(token) !== key ||
            files.has(key) ||
            req.headers.authorization ||
            req.headers.apikey
          ) {
            json(res, 403, { message: "invalid signed upload" });
            return;
          }
          const parts = [];
          for await (const p of req) parts.push(p);
          files.set(key, {
            b: Buffer.concat(parts),
            mime: req.headers["content-type"],
          });
          json(res, 200, { Key: key });
          return;
        }
        if (path.startsWith("/object/sign/") && req.method === "GET") {
          if (readTokens.get(token) !== key || !files.has(key)) {
            json(res, 404, { message: "private" });
            return;
          }
          const { b } = files.get(key);
          res.writeHead(206, {
            "Content-Type": "video/mp4",
            "Content-Range": `bytes 0-15/${b.length}`,
            "Content-Length": 16,
          });
          res.end(b.subarray(0, 16));
          return;
        }
        if (req.headers.apikey !== storageKey) {
          json(res, 401, { message: "server key required" });
          return;
        }
        if (path === `/bucket/${bucket}`) {
          json(res, 200, {
            id: bucket,
            name: bucket,
            public: false,
            file_size_limit: 25165824,
            allowed_mime_types: ["video/mp4", "video/webm"],
          });
          return;
        }
        if (path.startsWith("/object/upload/sign/") && req.method === "POST") {
          const t = randomUUID();
          uploadTokens.set(t, key);
          json(res, 200, { url: `${path}?token=${t}` });
          return;
        }
        if (path.startsWith("/object/info/") && files.has(key)) {
          const { b, mime } = files.get(key);
          json(res, 200, {
            id: key,
            version: "1",
            name: key,
            bucket_id: bucket,
            size: b.length,
            content_type: mime,
            metadata: { size: b.length, mimetype: mime },
          });
          return;
        }
        if (path.startsWith("/object/sign/") && req.method === "POST") {
          const t = randomUUID();
          readTokens.set(t, key);
          json(res, 200, { signedURL: `${path}?token=${t}` });
          return;
        }
        json(res, 404, { message: "object not found" });
      } catch {
        json(res, 500, { message: "fixture failed" });
      }
    });
    fixture.listen(0, "127.0.0.1");
    await once(fixture, "listening");
    const base = await appServer({
      DATABASE_URL: url.href,
      SUPABASE_URL: "http://127.0.0.1:" + fixture.address().port,
      SUPABASE_SERVICE_ROLE_KEY: storageKey,
      SUPABASE_STORAGE_BUCKET: bucket,
    });
    assert.equal(
      (await fetch(base + "/api/health").then((r) => r.json())).database,
      "ready",
    );
    async function register() {
      const r = await jpost(base, "/api/auth", {
        action: "register",
        email: randomUUID() + "@example.invalid",
        password: randomUUID() + "!",
        name: "اختبار النشر",
      });
      assert.equal(r.status, 201);
      const d = await r.json();
      return {
        id: d.user.id,
        cookie: r.headers.get("set-cookie").split(";")[0],
      };
    }
    const user = await register(),
      other = await register();
    const film = await readFile("public/history/films/rome.mp4"),
      box = Buffer.alloc(5 * 1024 * 1024);
    box.writeUInt32BE(box.length);
    box.write("free", 4);
    const video = Buffer.concat([film, box]);
    assert.ok(video.length > 4500000);
    const prepare = (library = "athar", size = video.length) =>
      jpost(
        base,
        "/api/uploads/prepare",
        { library, mime: "video/mp4", bytes: size },
        user.cookie,
      );
    assert.equal(
      (
        await jpost(base, "/api/uploads/prepare", {
          library: "athar",
          mime: "video/mp4",
          bytes: video.length,
        })
      ).status,
      401,
    );
    assert.equal((await prepare("athar", 25165825)).status, 413);
    const r = await prepare();
    assert.equal(r.status, 200);
    const upload = await r.json();
    assert.equal(upload.mode, "direct");
    assert.ok(!JSON.stringify(upload).includes(storageKey));
    const submit = (ticket, cookie = user.cookie, lib = "athar") => {
      const data = new FormData();
      for (const [k, v] of Object.entries({
        title: "اختبار النشر الخاص",
        description: "مشاركة محلية لاختبار تهيئة الاستضافة.",
        era: "ancient",
        topic: "civilizations",
        rights: "Original editorial file, local acceptance test.",
        consent: "true",
        reference: "https://colosseo.it/en/area/the-colosseum/",
        mode: "direct",
        ticket,
        competitionId: "botola",
        rightsEvidence: "Licensed local test file for checking deployment.",
        rightsAccepted: "true",
      }))
        data.set(k, v);
      return fetch(
        base + (lib === "athar" ? "/api/athar/stories" : "/api/highlights"),
        {
          method: "POST",
          headers: { Cookie: cookie, Origin: base },
          body: data,
        },
      );
    };
    assert.equal((await submit(upload.ticket)).status, 422);
    assert.equal((await submit(upload.ticket, other.cookie)).status, 409);
    assert.equal(
      (await submit(upload.ticket, user.cookie, "koora")).status,
      409,
    );
    assert.equal(
      (
        await fetch(upload.uploadUrl, {
          method: "PUT",
          headers: { "Content-Type": "video/mp4", "x-upsert": "false" },
          body: video,
        })
      ).status,
      200,
    );
    const completed = await Promise.all([
      submit(upload.ticket),
      submit(upload.ticket),
    ]);
    assert.deepEqual(completed.map((x) => x.status).sort(), [201, 409]);
    const post = await completed.find((x) => x.status === 201).json();
    assert.equal(post.status, "pending");
    const media = base + "/api/media/" + post.id + "?library=athar";
    assert.equal((await fetch(media, { redirect: "manual" })).status, 404);
    assert.equal(
      (
        await fetch(media, {
          headers: { Cookie: user.cookie },
          redirect: "manual",
        })
      ).status,
      307,
    );
    await db.execute(
      sql`update koora_users set role='admin' where id=${user.id}`,
    );
    const decide = (action) =>
      fetch(base + "/api/athar/stories", {
        method: "PATCH",
        headers: {
          Cookie: user.cookie,
          Origin: base,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          id: post.id,
          action,
          verified: true,
          note: "قرار اختبار محلي فقط",
        }),
      });
    assert.equal((await decide("approve")).status, 200);
    assert.equal((await fetch(media, { redirect: "manual" })).status, 307);
    assert.equal((await decide("reject")).status, 200);
    assert.equal((await fetch(media, { redirect: "manual" })).status, 404);
    const invalid = await (await prepare()).json();
    await fetch(invalid.uploadUrl, {
      method: "PUT",
      body: Buffer.alloc(video.length),
      headers: { "Content-Type": "video/mp4" },
    });
    assert.equal((await submit(invalid.ticket)).status, 415);
    const smaller = await (await prepare()).json();
    await fetch(smaller.uploadUrl, {
      method: "PUT",
      body: film,
      headers: { "Content-Type": "video/mp4" },
    });
    assert.equal((await submit(smaller.ticket)).status, 422);
    const sports = await (await prepare("koora")).json();
    await fetch(sports.uploadUrl, {
      method: "PUT",
      body: video,
      headers: { "Content-Type": "video/mp4" },
    });
    assert.equal(
      (await submit(sports.ticket, user.cookie, "koora")).status,
      201,
    );
    console.log(
      "PASS: 5+ MiB upload bypasses the application request body; owner/library binding, content validation, one-time atomic redemption, private review, publication and withdrawal.",
    );
    console.log(
      "PASS: direct upload works for both Athar and KOORA+. Storage responses were simulated locally; this is not a hosted deployment test.",
    );
  } finally {
    for (const child of children) {
      if (child.exitCode === null) {
        const exited = once(child, "exit");
        child.kill("SIGTERM");
        await exited.catch(() => {});
      }
    }
    if (fixture) {
      fixture.closeAllConnections();
      await new Promise((r) => fixture.close(r));
    }
    if (testPool) await testPool.end();
    if (created)
      await owner.execute(
        sql`drop database ${sql.identifier(id)} with (force)`,
      );
    await ownerPool.end();
  }
}
