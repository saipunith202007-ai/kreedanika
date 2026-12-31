/*
# Add stock quantity tracking to toys table

## Purpose
Previously the admin could only set a static stock status (In Stock / Low Stock /
Out of Stock) per product. Now the admin enters an actual stock count, and the
stock status updates automatically:
  - stock_quantity = 0  → "Out of Stock"
  - stock_quantity < 5  → "Low Stock"
  - stock_quantity >= 5 → "In Stock"

When a customer places an order, the stock quantity is automatically decremented
by the ordered amount for each product, so the stock level stays accurate without
manual updates.

## How to apply
Run this SQL in the Supabase Dashboard → SQL Editor:
  1. Go to https://supabase.com/dashboard/project/mvtnfmtwqyrytjnsaxsx/sql/new
  2. Paste this entire file
  3. Click Run

## Changes
1. Adds `stock_quantity` integer column to `toys` table (nullable, default 0).
2. Adds a trigger that auto-updates `stock_status` whenever `stock_quantity`
   changes.
3. Adds a trigger that decrements `stock_quantity` when an order item is
   inserted, which also auto-updates the stock status.

## Security
No RLS or policy changes — the `toys` and `order_items` tables already have
appropriate policies. The new column inherits existing table-level access.
*/

ALTER TABLE toys
  ADD COLUMN IF NOT EXISTS stock_quantity integer DEFAULT 0;

-- Function to auto-update stock_status based on stock_quantity
CREATE OR REPLACE FUNCTION auto_update_stock_status()
RETURNS trigger AS $$
BEGIN
  IF NEW.stock_quantity IS NOT NULL THEN
    IF NEW.stock_quantity <= 0 THEN
      NEW.stock_status := 'Out of Stock';
    ELSIF NEW.stock_quantity < 5 THEN
      NEW.stock_status := 'Low Stock';
    ELSE
      NEW.stock_status := 'In Stock';
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_auto_stock_status ON toys;
CREATE TRIGGER trg_auto_stock_status
  BEFORE INSERT OR UPDATE OF stock_quantity ON toys
  FOR EACH ROW
  EXECUTE FUNCTION auto_update_stock_status();

-- Function to decrement stock when an order item is created
CREATE OR REPLACE FUNCTION decrement_stock_on_order()
RETURNS trigger AS $$
BEGIN
  UPDATE toys
    SET stock_quantity = GREATEST(stock_quantity - NEW.quantity, 0)
    WHERE id = NEW.toy_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_decrement_stock ON order_items;
CREATE TRIGGER trg_decrement_stock
  AFTER INSERT ON order_items
  FOR EACH ROW
  EXECUTE FUNCTION decrement_stock_on_order();
