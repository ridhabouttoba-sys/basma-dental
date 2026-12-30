-- Cloudflare D1 Schema for Basma Dental Studio (استوديو بسمة لطب الأسنان)
CREATE TABLE IF NOT EXISTS bookings (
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
);

CREATE INDEX IF NOT EXISTS idx_bookings_created_at ON bookings(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_bookings_status ON bookings(status);
