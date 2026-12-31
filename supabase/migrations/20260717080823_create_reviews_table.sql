/*
# Create reviews table

1. New Tables
- `reviews`
  - `id` (uuid, primary key)
  - `toy_id` (uuid, FK to toys.id, ON DELETE CASCADE)
  - `user_id` (uuid, FK to auth.users.id, ON DELETE CASCADE)
  - `user_email` (text, denormalized for display)
  - `user_name` (text, denormalized for display)
  - `rating` (integer 1-5, not null)
  - `title` (text, optional short summary)
  - `body` (text, the review text)
  - `is_approved` (boolean, default false — admin must approve before public display)
  - `created_at` (timestamptz, default now())
  - `updated_at` (timestamptz, default now())
2. Security
- Enable RLS on `reviews`.
- SELECT: anyone (anon, authenticated) can read approved reviews; the review author can always read their own.
- INSERT: any authenticated user can insert a review for themselves.
- UPDATE: admin users (via admin_users table membership) can update any review (e.g. approve/disapprove).
- DELETE: admin users can delete any review; authors can delete their own.
3. Indexes
- Index on `toy_id` for fast product lookups.
- Index on `is_approved` for filtering.
*/

CREATE TABLE IF NOT EXISTS reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  toy_id uuid NOT NULL REFERENCES toys(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  user_email text,
  user_name text,
  rating integer NOT NULL CHECK (rating >= 1 AND rating <= 5),
  title text,
  body text,
  is_approved boolean NOT NULL DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_reviews_toy_id ON reviews(toy_id);
CREATE INDEX IF NOT EXISTS idx_reviews_is_approved ON reviews(is_approved);

ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;

-- SELECT: public can read approved reviews; authors can read their own (any approval state)
DROP POLICY IF EXISTS "public_read_approved_reviews" ON reviews;
CREATE POLICY "public_read_approved_reviews"
  ON reviews FOR SELECT
  TO anon, authenticated
  USING (is_approved = true OR user_id = auth.uid());

-- INSERT: authenticated users can create their own reviews
DROP POLICY IF EXISTS "insert_own_reviews" ON reviews;
CREATE POLICY "insert_own_reviews"
  ON reviews FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- UPDATE: admins can update any review (approve/disapprove/edit)
DROP POLICY IF EXISTS "admin_update_reviews" ON reviews;
CREATE POLICY "admin_update_reviews"
  ON reviews FOR UPDATE
  TO authenticated
  USING (
    EXISTS (SELECT 1 FROM admin_users WHERE admin_users.id = auth.uid())
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM admin_users WHERE admin_users.id = auth.uid())
  );

-- DELETE: admins can delete any review; authors can delete their own
DROP POLICY IF EXISTS "admin_delete_reviews" ON reviews;
CREATE POLICY "admin_delete_reviews"
  ON reviews FOR DELETE
  TO authenticated
  USING (
    EXISTS (SELECT 1 FROM admin_users WHERE admin_users.id = auth.uid())
    OR user_id = auth.uid()
  );
