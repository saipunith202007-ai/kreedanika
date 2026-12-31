/*
  # Page Builder Sections System
  
  1. New Tables
    - `page_sections`
      - `id` (uuid, primary key)
      - `page_id` (uuid, references custom_pages)
      - `section_type` (text) - Type: hero, text, image_text, features, cta, etc.
      - `section_data` (jsonb) - Flexible data storage for section content
      - `display_order` (integer)
      - `is_visible` (boolean)
      - `created_at` (timestamp)
      - `updated_at` (timestamp)
  
  2. Updates
    - Add `use_page_builder` column to custom_pages
  
  3. Security
    - Enable RLS on page_sections
    - Public can read visible sections
    - Only admins can create/edit/delete sections
*/

-- Add page builder flag to custom_pages
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'custom_pages' AND column_name = 'use_page_builder'
  ) THEN
    ALTER TABLE custom_pages ADD COLUMN use_page_builder boolean DEFAULT false;
  END IF;
END $$;

-- Create page_sections table
CREATE TABLE IF NOT EXISTS page_sections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  page_id uuid REFERENCES custom_pages(id) ON DELETE CASCADE NOT NULL,
  section_type text NOT NULL,
  section_data jsonb DEFAULT '{}'::jsonb,
  display_order integer DEFAULT 0,
  is_visible boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE page_sections ENABLE ROW LEVEL SECURITY;

-- Public can read visible sections of visible pages
CREATE POLICY "Anyone can read visible sections"
  ON page_sections
  FOR SELECT
  TO public
  USING (
    is_visible = true AND
    EXISTS (
      SELECT 1 FROM custom_pages
      WHERE custom_pages.id = page_sections.page_id
      AND custom_pages.is_visible = true
    )
  );

-- Admins can see all sections
CREATE POLICY "Admins can read all sections"
  ON page_sections
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.id = auth.uid()
    )
  );

-- Admins can create sections
CREATE POLICY "Admins can create sections"
  ON page_sections
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.id = auth.uid()
    )
  );

-- Admins can update sections
CREATE POLICY "Admins can update sections"
  ON page_sections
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

-- Admins can delete sections
CREATE POLICY "Admins can delete sections"
  ON page_sections
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.id = auth.uid()
    )
  );

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_page_sections_page_id ON page_sections(page_id, display_order);
CREATE INDEX IF NOT EXISTS idx_page_sections_visible ON page_sections(is_visible);
