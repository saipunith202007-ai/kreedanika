/*
# Add stock_quantity column to toys table

1. Modified Tables
- `toys`: adds `stock_quantity` integer column (defaults to 0) to track inventory count.
2. Notes
- The `stock_status` column already exists (text: 'In Stock' / 'Low Stock' / 'Out of Stock').
- This migration adds the numeric quantity column that the admin product form saves.
- Idempotent: uses DO $$ block to only add the column if it doesn't already exist.
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'toys' AND column_name = 'stock_quantity'
  ) THEN
    ALTER TABLE toys ADD COLUMN stock_quantity integer NOT NULL DEFAULT 0;
  END IF;
END $$;
