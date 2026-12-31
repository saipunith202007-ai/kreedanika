-- Fix: admins need to see ALL reviews (including pending ones from other users)
-- The current SELECT policy only allows seeing approved reviews OR own reviews,
-- so pending reviews submitted by other users are invisible to admins.

DROP POLICY IF EXISTS "public_read_approved_reviews" ON reviews;

CREATE POLICY "public_read_approved_reviews"
  ON reviews FOR SELECT
  TO anon, authenticated
  USING (
    is_approved = true
    OR user_id = auth.uid()
    OR EXISTS (SELECT 1 FROM admin_users WHERE admin_users.id = auth.uid())
  );
