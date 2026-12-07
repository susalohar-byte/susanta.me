-- Automatic delivery of the guide access link (WhatsApp + email) after payment.
ALTER TABLE guide_orders ADD COLUMN lang TEXT NOT NULL DEFAULT 'en';
ALTER TABLE guide_orders ADD COLUMN email_sent_at TEXT;
ALTER TABLE guide_orders ADD COLUMN whatsapp_sent_at TEXT;
ALTER TABLE guide_orders ADD COLUMN delivery_error TEXT NOT NULL DEFAULT '';
