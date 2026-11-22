-- Remove placeholder testimonials and unverifiable stats. Reviews are hidden (not deleted) so real ones can be added in /admin.
UPDATE reviews SET published = 0;
INSERT INTO settings (key, value) VALUES ('stat_1_value', '7 days'), ('stat_1_label', 'From idea to live launch'), ('stat_2_value', '15 min'), ('stat_2_label', 'Usual WhatsApp reply time'),
  ('stat_3_value', '3'), ('stat_3_label', 'Languages: Bengali, Hindi, English'), ('stat_4_value', '50%'), ('stat_4_label', 'Pay the rest after you approve')
  ON CONFLICT(key) DO UPDATE SET value = excluded.value;
UPDATE services SET sticker = '📈 Every lead tracked' WHERE slug = 'lead-generation' AND sticker = '+3.2x leads';
