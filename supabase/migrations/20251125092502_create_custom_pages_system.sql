/*
  # Custom Pages Management System
  
  1. New Tables
    - `custom_pages`
      - `id` (uuid, primary key)
      - `slug` (text, unique) - URL identifier for the page
      - `title` (text) - Page title shown in navigation
      - `nav_label` (text) - Label shown in navigation menu
      - `content` (text) - Main page content (supports HTML/markdown)
      - `is_visible` (boolean) - Whether page appears in navigation
      - `display_order` (integer) - Order in navigation menu
      - `show_in_nav` (boolean) - Whether to show in main navigation
      - `meta_description` (text) - SEO meta description
      - `created_at` (timestamp)
      - `updated_at` (timestamp)
      - `created_by` (uuid, references admin_users)
  
  2. Security
    - Enable RLS on custom_pages
    - Public can read visible pages
    - Only admins can create/edit/delete pages
*/

-- Create custom_pages table
CREATE TABLE IF NOT EXISTS custom_pages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE NOT NULL,
  title text NOT NULL,
  nav_label text NOT NULL,
  content text DEFAULT '',
  is_visible boolean DEFAULT true,
  display_order integer DEFAULT 0,
  show_in_nav boolean DEFAULT true,
  meta_description text DEFAULT '',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  created_by uuid REFERENCES admin_users(id)
);

-- Enable RLS
ALTER TABLE custom_pages ENABLE ROW LEVEL SECURITY;

-- Public can read visible pages
CREATE POLICY "Anyone can read visible pages"
  ON custom_pages
  FOR SELECT
  TO public
  USING (is_visible = true);

-- Admins can see all pages
CREATE POLICY "Admins can read all pages"
  ON custom_pages
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.id = auth.uid()
    )
  );

-- Admins can create pages
CREATE POLICY "Admins can create pages"
  ON custom_pages
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.id = auth.uid()
    )
  );

-- Admins can update pages
CREATE POLICY "Admins can update pages"
  ON custom_pages
  FOR UPDATE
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

-- Admins can delete pages
CREATE POLICY "Admins can delete pages"
  ON custom_pages
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.id = auth.uid()
    )
  );

-- Create index for faster slug lookups
CREATE INDEX IF NOT EXISTS idx_custom_pages_slug ON custom_pages(slug);
CREATE INDEX IF NOT EXISTS idx_custom_pages_visible ON custom_pages(is_visible, show_in_nav, display_order);
