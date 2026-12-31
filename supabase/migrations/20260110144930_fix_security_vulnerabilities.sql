/*
  # Fix Critical Security Vulnerabilities

  1. Security Fixes
    - Remove dangerous admin_users INSERT policy that allows anyone to become admin
    - Restrict carousel_slides management to admins only
    - Restrict storage operations to admins only

  2. Changes Made
    - Drop insecure "Allow admin user creation during signup" policy
    - Replace carousel_slides policies to check admin_users table
    - Replace storage.objects policies to check admin_users table

  3. Important Notes
    - Admin users must now be created through Supabase Dashboard or using the create_admin_user function
    - Only authenticated users who exist in admin_users table can manage content
    - This ensures proper authorization and prevents unauthorized access
*/

-- ============================================
-- FIX 1: Remove dangerous admin user creation policy
-- ============================================

DROP POLICY IF EXISTS "Allow admin user creation during signup" ON admin_users;

-- Admin users can only be created by existing admins or through service role
CREATE POLICY "Only admins can create new admins"
  ON admin_users FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.id = auth.uid()
      AND admin_users.role = 'super_admin'
    )
  );

-- ============================================
-- FIX 2: Restrict carousel slides to admins only
-- ============================================

DROP POLICY IF EXISTS "Authenticated users can insert carousel slides" ON carousel_slides;
DROP POLICY IF EXISTS "Authenticated users can update carousel slides" ON carousel_slides;
DROP POLICY IF EXISTS "Authenticated users can delete carousel slides" ON carousel_slides;
DROP POLICY IF EXISTS "Authenticated users can view all carousel slides" ON carousel_slides;

-- Admins can view all slides (including inactive ones)
CREATE POLICY "Admins can view all carousel slides"
  ON carousel_slides
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.id = auth.uid()
    )
  );

-- Only admins can insert slides
CREATE POLICY "Admins can insert carousel slides"
  ON carousel_slides
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.id = auth.uid()
    )
  );

-- Only admins can update slides
CREATE POLICY "Admins can update carousel slides"
  ON carousel_slides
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

-- Only admins can delete slides
CREATE POLICY "Admins can delete carousel slides"
  ON carousel_slides
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.id = auth.uid()
    )
  );

-- ============================================
-- FIX 3: Restrict storage operations to admins only
-- ============================================

DROP POLICY IF EXISTS "Authenticated users can upload toy images" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can update toy images" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can delete toy images" ON storage.objects;

-- Only admins can upload images
CREATE POLICY "Admins can upload toy images"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'toy-images' AND
  EXISTS (
    SELECT 1 FROM admin_users
    WHERE admin_users.id = auth.uid()
  )
);

-- Only admins can update images
CREATE POLICY "Admins can update toy images"
ON storage.objects FOR UPDATE
TO authenticated
USING (
  bucket_id = 'toy-images' AND
  EXISTS (
    SELECT 1 FROM admin_users
    WHERE admin_users.id = auth.uid()
  )
)
WITH CHECK (
  bucket_id = 'toy-images' AND
  EXISTS (
    SELECT 1 FROM admin_users
    WHERE admin_users.id = auth.uid()
  )
);

-- Only admins can delete images
CREATE POLICY "Admins can delete toy images"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'toy-images' AND
  EXISTS (
    SELECT 1 FROM admin_users
    WHERE admin_users.id = auth.uid()
  )
);