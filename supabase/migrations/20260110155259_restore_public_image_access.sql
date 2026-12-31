/*
  # Restore Public Access to View Images

  1. Fix
    - Add back the public SELECT policy for storage.objects
    - This allows anyone (including non-authenticated users) to view images
    - Upload/update/delete remains restricted to admins only

  2. Security
    - Public can only SELECT (view) images from toy-images bucket
    - All write operations remain admin-only
*/

-- Drop the policy if it exists
DROP POLICY IF EXISTS "Public can view toy images" ON storage.objects;

-- Allow public to view images in toy-images bucket
CREATE POLICY "Public can view toy images"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'toy-images');
