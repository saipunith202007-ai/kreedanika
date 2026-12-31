/*
# Add media_type to homepage_sections and create store_locations table

1. Modified Tables
- `homepage_sections`: adds `media_type` text column (default 'image') to distinguish
  between image and video backgrounds for the hero section.

2. New Tables
- `store_locations`: stores multiple retail store locations.
  - `id` (uuid, primary key)
  - `name` (text, store name)
  - `city` (text, city)
  - `address` (text, full address)
  - `map_url` (text, Google Maps link)
  - `badge` (text, optional badge like "Flagship")
  - `is_active` (boolean, default true)
  - `order_position` (integer, default 0)
  - `created_at`, `updated_at` (timestamps)

3. Security
- RLS enabled on `store_locations`.
- Public read (anon + authenticated) so visitors can see stores.
- Only admins can insert/update/delete (via admin check subquery).

4. Data Migration
- Seeds `store_locations` with the existing single store from `site_content`.
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'homepage_sections' AND column_name = 'media_type'
  ) THEN
    ALTER TABLE homepage_sections ADD COLUMN media_type text NOT NULL DEFAULT 'image';
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS store_locations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  city text NOT NULL,
  address text NOT NULL,
  map_url text,
  badge text DEFAULT '',
  is_active boolean NOT NULL DEFAULT true,
  order_position integer NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE store_locations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "public_read_store_locations" ON store_locations;
CREATE POLICY "public_read_store_locations" ON store_locations
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "admin_insert_store_locations" ON store_locations;
CREATE POLICY "admin_insert_store_locations" ON store_locations
  FOR INSERT TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM admin_users WHERE admin_users.id = auth.uid())
  );

DROP POLICY IF EXISTS "admin_update_store_locations" ON store_locations;
CREATE POLICY "admin_update_store_locations" ON store_locations
  FOR UPDATE TO authenticated USING (
    EXISTS (SELECT 1 FROM admin_users WHERE admin_users.id = auth.uid())
  ) WITH CHECK (
    EXISTS (SELECT 1 FROM admin_users WHERE admin_users.id = auth.uid())
  );

DROP POLICY IF EXISTS "admin_delete_store_locations" ON store_locations;
CREATE POLICY "admin_delete_store_locations" ON store_locations
  FOR DELETE TO authenticated USING (
    EXISTS (SELECT 1 FROM admin_users WHERE admin_users.id = auth.uid())
  );

-- Seed with existing store data if table is empty
INSERT INTO store_locations (name, city, address, map_url, badge, order_position)
SELECT
  COALESCE((SELECT value FROM site_content WHERE section='store' AND key='store_name'), 'Kreedanika Store'),
  COALESCE((SELECT value FROM site_content WHERE section='store' AND key='store_city'), 'Hyderabad'),
  COALESCE((SELECT value FROM site_content WHERE section='store' AND key='store_address'), 'Aira Global Hub, Snehapuri Colony, L. B. Nagar, Hyderabad, Telangana 500074'),
  COALESCE((SELECT value FROM site_content WHERE section='store' AND key='store_map_url'), 'https://maps.app.goo.gl/dMKEsEwvL5LqpUAu5'),
  COALESCE((SELECT value FROM site_content WHERE section='store' AND key='store_badge'), 'Flagship'),
  0
WHERE NOT EXISTS (SELECT 1 FROM store_locations);
