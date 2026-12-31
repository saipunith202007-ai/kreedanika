-- Link reviews to delivered orders and enforce that only buyers of a delivered order can review.
ALTER TABLE reviews
  ADD COLUMN IF NOT EXISTS order_id uuid REFERENCES orders(id) ON DELETE SET NULL;

-- One review per (user, toy, order) to prevent duplicates
DROP INDEX IF EXISTS idx_reviews_unique_user_toy_order;
CREATE UNIQUE INDEX idx_reviews_unique_user_toy_order
  ON reviews(user_id, toy_id, order_id)
  WHERE order_id IS NOT NULL;

-- Replace the insert policy: a user may insert a review for a toy only if they have
-- a Delivered order that contains that toy. The order_id must match that order.
DROP POLICY IF EXISTS "insert_own_reviews" ON reviews;

CREATE POLICY "insert_own_reviews"
  ON reviews FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND order_id IS NOT NULL
    AND EXISTS (
      SELECT 1
      FROM orders o
      JOIN order_items oi ON oi.order_id = o.id
      WHERE o.id = reviews.order_id
        AND o.user_id = auth.uid()
        AND o.status = 'Delivered'
        AND oi.toy_id = reviews.toy_id
    )
  );

-- Allow users to see their own reviews regardless of approval state (already covered
-- by public_read_approved_reviews, but make sure own reviews are visible even before approval).
-- The existing SELECT policy already handles user_id = auth.uid(), so no change needed.
