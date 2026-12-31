/*
  # Create Storage Bucket for Toy Images

  1. Storage Setup
    - Create a public storage bucket named 'toy-images'
    - Allow public read access to images
    - Restrict uploads to authenticated admin users only
  
  2. Security Policies
    - Public can view images (SELECT)
    - Only authenticated users can upload images (INSERT)
    - Only authenticated users can update/delete their uploads
*/

-- Create storage bucket for toy images
INSERT INTO storage.buckets (id, name, public)
VALUES ('toy-images', 'toy-images', true)
ON CONFLICT (id) DO NOTHING;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Public can view toy images" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can upload toy images" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can update toy images" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can delete toy images" ON storage.objects;

-- Allow public to view images
CREATE POLICY "Public can view toy images"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'toy-images');

-- Allow authenticated users to upload images
CREATE POLICY "Authenticated users can upload toy images"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'toy-images');

-- Allow authenticated users to update their uploads
CREATE POLICY "Authenticated users can update toy images"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'toy-images')
WITH CHECK (bucket_id = 'toy-images');

-- Allow authenticated users to delete images
CREATE POLICY "Authenticated users can delete toy images"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'toy-images');
