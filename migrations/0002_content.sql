-- Cloudflare D1 Schema for CMS copy and editorial posts
CREATE TABLE IF NOT EXISTS content_kv (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
