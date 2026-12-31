/*
  # Create Homepage Sections Table
  
  1. New Table
    - `homepage_sections` - Stores editable content for homepage sections
      - `id` (uuid, primary key)
      - `title` (text)
      - `subtitle` (text)
      - `content` (text)
      - `image_url` (text)
      - `button_text` (text)
      - `button_link` (text)
      - `order_position` (integer)
      - `is_visible` (boolean)
      - `section_type` (text)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)
  
  2. Security
    - Enable RLS on `homepage_sections` table
    - Add policy for public read access
    - Add policy for authenticated admin users to manage content
  
  3. Initial Data
    - Insert default hero section
*/

-- Create homepage_sections table
CREATE TABLE IF NOT EXISTS homepage_sections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL DEFAULT '',
  subtitle text NOT NULL DEFAULT '',
  content text NOT NULL DEFAULT '',
  image_url text NOT NULL DEFAULT '',
  button_text text NOT NULL DEFAULT '',
  button_link text NOT NULL DEFAULT '',
  order_position integer NOT NULL DEFAULT 0,
  is_visible boolean NOT NULL DEFAULT true,
  section_type text NOT NULL DEFAULT 'hero',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE homepage_sections ENABLE ROW LEVEL SECURITY;

-- Allow public read access
CREATE POLICY "Anyone can view homepage sections"
  ON homepage_sections
  FOR SELECT
  TO public
  USING (true);

-- Allow authenticated admin users to manage content
CREATE POLICY "Admin users can manage homepage sections"
  ON homepage_sections
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.id = auth.uid()
    )
  );

-- Insert default hero section
INSERT INTO homepage_sections (
  title,
  subtitle,
  content,
  button_text,
  button_link,
  section_type,
  order_position,
  is_visible
)
VALUES (
  'Discover Premium Toys for 2025 Holidays',
  'Quality Gifts That Inspire Joy & Imagination',
  '',
  'Explore Collection',
  '/shop',
  'hero',
  0,
  true
)
ON CONFLICT DO NOTHING;
