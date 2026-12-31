/*
# Add display_order to toys table

1. Changes
- Adds `display_order` (integer, default 0) to `toys` so admin can reorder products.
- Backfills existing rows with sequential order based on created_at so nothing jumps.
2. Security
- No RLS changes. Existing policies still apply.
*/

ALTER TABLE toys ADD COLUMN IF NOT EXISTS display_order integer NOT NULL DEFAULT 0;

DO $$
DECLARE
  row RECORD;
  counter integer := 0;
BEGIN
  FOR row IN SELECT id FROM toys ORDER BY created_at ASC LOOP
    counter := counter + 1;
    UPDATE toys SET display_order = counter WHERE id = row.id;
  END LOOP;
END $$;

CREATE INDEX IF NOT EXISTS idx_toys_display_order ON toys(display_order);
