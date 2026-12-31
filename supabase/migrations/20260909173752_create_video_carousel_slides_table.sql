/*
# Create Video Carousel Slides Table

1. New Tables
   - `video_carousel_slides`
     - `id` (uuid, primary key)
     - `title` (text) - Main heading for the video slide
     - `subtitle` (text) - Supporting text
     - `video_url` (text) - URL to the video stored in Cloudinary
     - `poster_url` (text) - Optional poster/preview image URL
     - `display_order` (integer) - Order of slides
     - `is_active` (boolean) - Whether slide is visible
     - `created_at` (timestamptz)
     - `updated_at` (timestamptz)

2. Security
   - Enable RLS on `video_carousel_slides`.
   - Public read access to active slides (anon + authenticated).
   - Authenticated users can manage all slides (insert/update/delete).

3. Notes
   - Videos are stored in Cloudinary under the `toy-store/video-carousel` folder.
   - The video carousel is separate from the existing image carousel_slides table.
*/

CREATE TABLE IF NOT EXISTS video_carousel_slides (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  subtitle text NOT NULL DEFAULT '',
  video_url text NOT NULL,
  poster_url text,
  display_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE video_carousel_slides ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can view active video carousel slides" ON video_carousel_slides;
CREATE POLICY "Anyone can view active video carousel slides"
  ON video_carousel_slides
  FOR SELECT
  TO anon, authenticated
  USING (is_active = true);

DROP POLICY IF EXISTS "Authenticated can view all video carousel slides" ON video_carousel_slides;
CREATE POLICY "Authenticated can view all video carousel slides"
  ON video_carousel_slides
  FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "Authenticated can insert video carousel slides" ON video_carousel_slides;
CREATE POLICY "Authenticated can insert video carousel slides"
  ON video_carousel_slides
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

DROP POLICY IF EXISTS "Authenticated can update video carousel slides" ON video_carousel_slides;
CREATE POLICY "Authenticated can update video carousel slides"
  ON video_carousel_slides
  FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "Authenticated can delete video carousel slides" ON video_carousel_slides;
CREATE POLICY "Authenticated can delete video carousel slides"
  ON video_carousel_slides
  FOR DELETE
  TO authenticated
  USING (true);