/*
  # Add Multiple Images Support for Toys

  1. New Tables
    - `toy_images`
      - `id` (uuid, primary key)
      - `toy_id` (uuid, foreign key to toys)
      - `image_url` (text, image URL)
      - `display_order` (integer, for sorting images)
      - `created_at` (timestamp)

  2. Changes
    - Keep existing `image_url` column in toys table for backwards compatibility
    - The first image in toy_images will be considered the primary image

  3. Security
    - Enable RLS on `toy_images` table
    - Allow public read access for all users
    - Only admins can insert, update, or delete images
*/

CREATE TABLE IF NOT EXISTS toy_images (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  toy_id uuid NOT NULL REFERENCES toys(id) ON DELETE CASCADE,
  image_url text NOT NULL,
  display_order integer NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE toy_images ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view toy images"
  ON toy_images FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Admins can insert toy images"
  ON toy_images FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.id = auth.uid()
    )
  );

CREATE POLICY "Admins can update toy images"
  ON toy_images FOR UPDATE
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

CREATE POLICY "Admins can delete toy images"
  ON toy_images FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.id = auth.uid()
    )
  );

CREATE INDEX IF NOT EXISTS toy_images_toy_id_idx ON toy_images(toy_id);
CREATE INDEX IF NOT EXISTS toy_images_display_order_idx ON toy_images(toy_id, display_order);