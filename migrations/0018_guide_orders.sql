-- Buyers of the paid "Make Viral Videos with Claude" guide.
-- status: created (checkout opened) · paid (has access) · revoked (access removed)
-- source: razorpay (paid on the website) · manual (unlocked from /admin, e.g. UPI on WhatsApp)
CREATE TABLE IF NOT EXISTS guide_orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id TEXT UNIQUE,
  payment_id TEXT,
  name TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  amount INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'created',
  source TEXT NOT NULL DEFAULT 'razorpay',
  token TEXT UNIQUE,
  note TEXT NOT NULL DEFAULT '',
  ip_hash TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  paid_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_guide_orders_status ON guide_orders (status, created_at);
