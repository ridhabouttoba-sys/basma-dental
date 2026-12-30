// Cloudflare Pages Function: PATCH & DELETE /api/bookings/:id
function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store"
    }
  });
}

const ALLOWED_STATUS = new Set(["pending", "confirmed", "completed", "cancelled"]);

export async function onRequestPatch(context) {
  const db = context.env?.DB;
  if (!db) {
    return json({ ok: false, reason: "D1_NOT_BOUND" }, 503);
  }
  const id = String(context.params.id || "").trim();
  const body = await context.request.json();
  const status = String(body.status || "").trim();
  if (!id || !ALLOWED_STATUS.has(status)) {
    return json({ ok: false, error: "INVALID_INPUT" }, 400);
  }
  await db.prepare("UPDATE bookings SET status = ? WHERE id = ?").bind(status, id).run();
  return json({ ok: true, id, status });
}

export async function onRequestDelete(context) {
  const db = context.env?.DB;
  if (!db) {
    return json({ ok: false, reason: "D1_NOT_BOUND" }, 503);
  }
  const id = String(context.params.id || "").trim();
  if (!id) {
    return json({ ok: false, error: "MISSING_ID" }, 400);
  }
  await db.prepare("DELETE FROM bookings WHERE id = ?").bind(id).run();
  return json({ ok: true, id });
}
