-- Add Delhivery shipping columns to orders table
ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS delhivery_waybill text,
  ADD COLUMN IF NOT EXISTS delhivery_shipment_id text,
  ADD COLUMN IF NOT EXISTS delhivery_status text,
  ADD COLUMN IF NOT EXISTS delhivery_pickup_token text,
  ADD COLUMN IF NOT EXISTS delhivery_created_at timestamptz,
  ADD COLUMN IF NOT EXISTS delhivery_error text;

-- Add Delhivery config to payment_config table (reusing as a general config store)
INSERT INTO payment_config (key, value)
  VALUES ('delhivery_api_token', '8563d12e24d6d2045c905d83f82ba8acbd8f9ab1')
  ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now();

-- Add Delhivery pickup location config (client must provide their registered pickup location name)
INSERT INTO payment_config (key, value)
  VALUES ('delhivery_pickup_location', 'KREEDANIKA')
  ON CONFLICT (key) DO NOTHING;

-- Add a column to order_items for product code (SKU) needed by Delhivery
ALTER TABLE order_items
  ADD COLUMN IF NOT EXISTS product_code text;

-- Update orders status CHECK to include new Delhivery-specific statuses
ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_status_check;
ALTER TABLE orders ADD CONSTRAINT orders_status_check CHECK (
  status = ANY(ARRAY[
    'Pending','Confirmed','Shipped','Delivered','Cancelled',
    'Awaiting Payment','Paid',
    'In Transit','Out for Delivery','RTO'
  ])
);

-- Create a table for Delhivery tracking history (webhook updates)
CREATE TABLE IF NOT EXISTS delhivery_tracking_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid REFERENCES orders(id) ON DELETE CASCADE,
  waybill text,
  status text,
  location text,
  remark text,
  event_time timestamptz,
  raw_payload jsonb,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE delhivery_tracking_events ENABLE ROW LEVEL SECURITY;

-- Admin can read all tracking events; customers can read their own order's events
CREATE POLICY "read_tracking_admin" ON delhivery_tracking_events
  FOR SELECT TO authenticated
  USING (
    EXISTS (SELECT 1 FROM admin_users au WHERE au.id = auth.uid())
    OR
    EXISTS (SELECT 1 FROM orders o WHERE o.id = delhivery_tracking_events.order_id AND o.user_id = auth.uid())
  );

-- Allow the edge function (service role) to insert tracking events
CREATE POLICY "insert_tracking_service" ON delhivery_tracking_events
  FOR INSERT TO authenticated
  WITH CHECK (true);
