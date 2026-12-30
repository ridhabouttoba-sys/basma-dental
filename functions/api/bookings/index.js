// Cloudflare Pages Function: GET & POST /api/bookings
const INIT_SQL = `CREATE TABLE IF NOT EXISTS bookings (
  id TEXT PRIMARY KEY,
  service_key TEXT,
  service TEXT NOT NULL,
  doctor_key TEXT,
  doctor TEXT NOT NULL,
  date TEXT NOT NULL,
  date_label TEXT,
  time TEXT NOT NULL,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TEXT NOT NULL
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

export async function onRequestGet(context) {
  const db = context.env?.DB;
  if (!db) {
    return json({ ok: false, reason: "D1_NOT_BOUND" }, 503);
  }
  await db.prepare(INIT_SQL).run();
  const { results } = await db
    .prepare(
      `SELECT id, service_key AS serviceKey, service, doctor_key AS doctorKey,
              doctor, date, date_label AS dateLabel, time, name, phone,
              status, created_at AS createdAt
       FROM bookings
       ORDER BY created_at DESC
       LIMIT 250`
    )
    .all();
  return json({ ok: true, bookings: results || [] });
}

export async function onRequestPost(context) {
  const db = context.env?.DB;
  if (!db) {
    return json({ ok: false, reason: "D1_NOT_BOUND" }, 503);
  }
  const body = await context.request.json();
  const id = String(body.id || "BS-" + Math.floor(10000 + Math.random() * 90000)).slice(0, 32);
  const name = String(body.name || "").trim().slice(0, 120);
  const phone = String(body.phone || "").trim().slice(0, 40);
  const service = String(body.service || "").trim().slice(0, 120);
  const doctor = String(body.doctor || "").trim().slice(0, 120);
  const date = String(body.date || "").trim().slice(0, 32);
  const time = String(body.time || "").trim().slice(0, 16);

  if (!name || !phone || !service || !date || !time) {
    return json({ ok: false, error: "MISSING_FIELDS" }, 400);
  }

  await db.prepare(INIT_SQL).run();
  await db
    .prepare(
      `INSERT OR REPLACE INTO bookings
        (id, service_key, service, doctor_key, doctor, date, date_label, time, name, phone, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(
      id,
      String(body.serviceKey || "").slice(0, 40),
      service,
      String(body.doctorKey || "").slice(0, 40),
      doctor,
      date,
      String(body.dateLabel || date).slice(0, 64),
      time,
      name,
      phone,
      String(body.status || "pending").slice(0, 24),
      String(body.createdAt || new Date().toISOString()).slice(0, 40)
    )
    .run();

  return json({ ok: true, id }, 201);
}
