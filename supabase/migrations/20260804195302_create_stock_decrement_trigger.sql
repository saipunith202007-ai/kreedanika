/*
# Auto-decrement toy stock on order item insert

1. New Functions
- `decrement_toy_stock()`: A SECURITY DEFINER trigger function that runs AFTER INSERT on `order_items`.
  It decrements `stock_quantity` by the ordered quantity (floor at 0) and auto-updates
  `stock_status` ('Out of Stock' / 'Low Stock' / 'In Stock') on the matching `toys` row.
2. New Triggers
- `trg_decrement_toy_stock_on_order`: Fires AFTER INSERT on each `order_items` row.
3. Security
- The function is SECURITY DEFINER (runs as the table owner) so it can update `toys`
  regardless of the caller's RLS permissions. This is safe because it only decrements
  stock by the exact quantity in the inserted order item — the caller cannot control
  the amount beyond what they're ordering.
- Idempotent: trigger is dropped-if-exists before creation so re-running is safe.
*/

CREATE OR REPLACE FUNCTION decrement_toy_stock()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE toys
  SET
    stock_quantity = GREATEST(COALESCE(stock_quantity, 0) - NEW.quantity, 0),
    stock_status = CASE
      WHEN GREATEST(COALESCE(stock_quantity, 0) - NEW.quantity, 0) <= 0 THEN 'Out of Stock'
      WHEN GREATEST(COALESCE(stock_quantity, 0) - NEW.quantity, 0) < 5 THEN 'Low Stock'
      ELSE 'In Stock'
    END
  WHERE id = NEW.toy_id;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_decrement_toy_stock_on_order ON order_items;

CREATE TRIGGER trg_decrement_toy_stock_on_order
  AFTER INSERT ON order_items
  FOR EACH ROW
  EXECUTE FUNCTION decrement_toy_stock();
