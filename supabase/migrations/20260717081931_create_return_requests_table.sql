/*
# Create return_requests table

1. New Tables
- `return_requests`
  - `id` (uuid, primary key)
  - `order_id` (uuid, FK to orders.id, ON DELETE CASCADE) — the order the return/exchange is for
  - `order_item_id` (uuid, FK to order_items.id, ON DELETE CASCADE) — the specific item
  - `toy_id` (uuid, FK to toys.id, ON DELETE CASCADE) — the toy being returned/exchanged
  - `user_id` (uuid, FK to auth.users.id, ON DELETE CASCADE, DEFAULT auth.uid()) — the requesting user
  - `user_email` (text, denormalized for admin display)
  - `user_name` (text, denormalized for admin display)
  - `type` (text, NOT NULL, CHECK in 'return','exchange') — return or exchange
  - `reason` (text, NOT NULL) — the reason the user provides
  - `status` (text, NOT NULL, DEFAULT 'pending', CHECK in 'pending','approved','rejected') — admin approval state
  - `admin_notes` (text, nullable) — optional notes from admin when approving/rejecting
  - `created_at` (timestamptz, DEFAULT now())
  - `updated_at` (timestamptz, DEFAULT now())
2. Security
- Enable RLS on `return_requests`.
- SELECT: users can see their own requests; admins can see all requests.
- INSERT: authenticated users can create requests for their own orders (must own the order, order must be Delivered, and the order_item must belong to that order).
- UPDATE: admins can update (approve/reject) any request.
- DELETE: admins can delete any request; users can cancel (delete) their own pending requests.
3. Indexes
- Index on `user_id` for user's own request lookups.
- Index on `status` for admin filtering.
- Index on `order_id` for order-based lookups.
*/

CREATE TABLE IF NOT EXISTS return_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  order_item_id uuid NOT NULL REFERENCES order_items(id) ON DELETE CASCADE,
  toy_id uuid NOT NULL REFERENCES toys(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  user_email text,
  user_name text,
  type text NOT NULL CHECK (type IN ('return', 'exchange')),
  reason text NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  admin_notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_return_requests_user_id ON return_requests(user_id);
CREATE INDEX IF NOT EXISTS idx_return_requests_status ON return_requests(status);
CREATE INDEX IF NOT EXISTS idx_return_requests_order_id ON return_requests(order_id);

ALTER TABLE return_requests ENABLE ROW LEVEL SECURITY;

-- SELECT: users see their own; admins see all
DROP POLICY IF EXISTS "select_return_requests" ON return_requests;
CREATE POLICY "select_return_requests"
  ON return_requests FOR SELECT
  TO authenticated
  USING (
    user_id = auth.uid()
    OR EXISTS (SELECT 1 FROM admin_users WHERE admin_users.id = auth.uid())
  );

-- INSERT: user can create a return/exchange for their own delivered order's item
DROP POLICY IF EXISTS "insert_return_requests" ON return_requests;
CREATE POLICY "insert_return_requests"
  ON return_requests FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1
      FROM orders o
      WHERE o.id = return_requests.order_id
        AND o.user_id = auth.uid()
        AND o.status = 'Delivered'
    )
    AND EXISTS (
      SELECT 1
      FROM order_items oi
      WHERE oi.id = return_requests.order_item_id
        AND oi.order_id = return_requests.order_id
        AND oi.toy_id = return_requests.toy_id
    )
  );

-- UPDATE: admins only (approve/reject)
DROP POLICY IF EXISTS "admin_update_return_requests" ON return_requests;
CREATE POLICY "admin_update_return_requests"
  ON return_requests FOR UPDATE
  TO authenticated
  USING (
    EXISTS (SELECT 1 FROM admin_users WHERE admin_users.id = auth.uid())
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM admin_users WHERE admin_users.id = auth.uid())
  );

-- DELETE: admins can delete any; users can cancel their own pending requests
DROP POLICY IF EXISTS "delete_return_requests" ON return_requests;
CREATE POLICY "delete_return_requests"
  ON return_requests FOR DELETE
  TO authenticated
  USING (
    EXISTS (SELECT 1 FROM admin_users WHERE admin_users.id = auth.uid())
    OR (user_id = auth.uid() AND status = 'pending')
  );
