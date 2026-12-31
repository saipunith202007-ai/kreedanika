-- Allow coupon deletion even when orders reference it:
-- set the order's coupon_id to NULL instead of blocking the delete.
ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_coupon_id_fkey;
ALTER TABLE orders ADD CONSTRAINT orders_coupon_id_fkey
  FOREIGN KEY (coupon_id) REFERENCES coupon_codes(id) ON DELETE SET NULL;
