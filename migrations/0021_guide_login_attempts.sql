-- Rate limit for "open with my number" on the Video Guide page.
CREATE TABLE IF NOT EXISTS guide_attempts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ip_hash TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_guide_attempts_ip ON guide_attempts (ip_hash, created_at);
CREATE INDEX IF NOT EXISTS idx_guide_orders_payment ON guide_orders (payment_id);
