// Cloudflare Pages Function: GET & PUT /api/content
// Public GET hydrates site CMS copy and published posts; PUT requires ADMIN_TOKEN when configured.
const INIT_SQL = `CREATE TABLE IF NOT EXISTS content_kv (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL
);`;

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store"
    }
  });
}

function isAuthorized(request, env) {
  const required = env?.ADMIN_TOKEN;
  if (!required) return true;
  const auth = request.headers.get("Authorization") || "";
  const headerToken = request.headers.get("X-Admin-Token") || "";
  const bearer = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  const supplied = bearer || headerToken.trim();
  if (!supplied || supplied.length !== required.length) return false;
  let diff = 0;
  for (let i = 0; i < required.length; i++) {
    diff |= supplied.charCodeAt(i) ^ required.charCodeAt(i);
  }
  return diff === 0;
}

export async function onRequestGet(context) {
  const db = context.env?.DB;
  if (!db) {
    return json({ ok: false, reason: "D1_NOT_BOUND" }, 503);
  }
  await db.prepare(INIT_SQL).run();
  const { results } = await db
    .prepare("SELECT key, value, updated_at AS updatedAt FROM content_kv")
    .all();

  let cms = null;
  let posts = null;
  for (const row of results || []) {
    try {
      if (row.key === "cms") cms = JSON.parse(row.value);
      if (row.key === "posts") posts = JSON.parse(row.value);
    } catch {
      // Ignore malformed stored JSON
    }
  }
  return json({ ok: true, cms, posts });
}

export async function onRequestPut(context) {
  const db = context.env?.DB;
  if (!db) {
    return json({ ok: false, reason: "D1_NOT_BOUND" }, 503);
  }
  if (!isAuthorized(context.request, context.env)) {
    return json({ ok: false, error: "UNAUTHORIZED" }, 401);
  }

  let body;
  try {
    body = await context.request.json();
  } catch {
    return json({ ok: false, error: "INVALID_JSON" }, 400);
  }

  await db.prepare(INIT_SQL).run();
  const now = new Date().toISOString();
  const stmt = db.prepare(
    `INSERT OR REPLACE INTO content_kv (key, value, updated_at) VALUES (?, ?, ?)`
  );

  let updated = 0;
  if (body.cms && typeof body.cms === "object" && !Array.isArray(body.cms)) {
    await stmt.bind("cms", JSON.stringify(body.cms).slice(0, 100000), now).run();
    updated++;
  }
  if (Array.isArray(body.posts)) {
    await stmt.bind("posts", JSON.stringify(body.posts).slice(0, 400000), now).run();
    updated++;
  }

  if (!updated) {
    return json({ ok: false, error: "NOTHING_TO_UPDATE" }, 400);
  }
  return json({ ok: true, updated, updatedAt: now });
}
