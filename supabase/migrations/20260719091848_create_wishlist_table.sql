/*
# Create wishlist table

1. New Tables
- `wishlists`
  - `id` (uuid, primary key)
  - `user_id` (uuid, not null, defaults to authenticated user, references auth.users, cascade delete)
  - `toy_id` (uuid, not null, references toys, cascade delete)
  - `created_at` (timestamptz, defaults to now())
  - Unique constraint on (user_id, toy_id) so a user can wishlist a toy only once.

2. Security
- Enable RLS on `wishlists`.
- Owner-scoped CRUD: each authenticated user can only access their own wishlist rows.
- SELECT/INSERT/UPDATE/DELETE each have their own policy scoped to auth.uid() = user_id.
- user_id defaults to auth.uid() so inserts that omit user_id still satisfy the WITH CHECK.

3. Notes
- This table is fully independent of cart_items. Adding/removing wishlist entries
  has no effect on the cart, and vice versa.
- Index on user_id for fast per-user lookups.
*/

CREATE TABLE IF NOT EXISTS wishlists (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  toy_id uuid NOT NULL REFERENCES toys(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now(),
  UNIQUE (user_id, toy_id)
);

CREATE INDEX IF NOT EXISTS idx_wishlists_user_id ON wishlists(user_id);

ALTER TABLE wishlists ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_wishlist" ON wishlists;
CREATE POLICY "select_own_wishlist" ON wishlists FOR SELECT
  TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_wishlist" ON wishlists;
CREATE POLICY "insert_own_wishlist" ON wishlists
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_wishlist" ON wishlists;
CREATE POLICY "update_own_wishlist" ON wishlists FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_wishlist" ON wishlists;
CREATE POLICY "delete_own_wishlist" ON wishlists FOR DELETE
  TO authenticated USING (auth.uid() = user_id);
