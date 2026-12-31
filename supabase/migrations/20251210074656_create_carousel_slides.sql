/*
  # Create Carousel Slides System

  1. New Tables
    - `carousel_slides`
      - `id` (uuid, primary key)
      - `title` (text) - Main heading for the slide
      - `subtitle` (text) - Supporting text
      - `image_url` (text) - URL to the slide image
      - `bg_color_from` (text) - Gradient start color
      - `bg_color_to` (text) - Gradient end color
      - `button_text` (text) - Call to action button text
      - `button_link` (text) - Optional link for button
      - `display_order` (integer) - Order of slides
      - `is_active` (boolean) - Whether slide is visible
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

  2. Security
    - Enable RLS on `carousel_slides` table
    - Add policy for public read access to active slides
    - Add policy for authenticated admins to manage slides

  3. Seed Data
    - Insert default carousel slides
*/

CREATE TABLE IF NOT EXISTS carousel_slides (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  subtitle text NOT NULL,
  image_url text NOT NULL,
  bg_color_from text NOT NULL DEFAULT '#1a4d7a',
  bg_color_to text NOT NULL DEFAULT '#2c5f8d',
  button_text text NOT NULL DEFAULT 'Shop Now',
  button_link text,
  display_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE carousel_slides ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view active carousel slides"
  ON carousel_slides
  FOR SELECT
  USING (is_active = true);

CREATE POLICY "Authenticated users can view all carousel slides"
  ON carousel_slides
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert carousel slides"
  ON carousel_slides
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update carousel slides"
  ON carousel_slides
  FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users can delete carousel slides"
  ON carousel_slides
  FOR DELETE
  TO authenticated
  USING (true);

-- Insert default slides
INSERT INTO carousel_slides (title, subtitle, image_url, bg_color_from, bg_color_to, display_order)
VALUES
  ('Discover Amazing Toys', 'Premium Quality Toys for Every Age', '/image.png', '#1a4d7a', '#2c5f8d', 1),
  ('Educational & Fun', 'Learning Through Play', '/image.png', '#c45500', '#e67300', 2),
  ('Best Deals', 'Save Big on Top Brands', '/image.png', '#007600', '#00a000', 3)
ON CONFLICT DO NOTHING;
