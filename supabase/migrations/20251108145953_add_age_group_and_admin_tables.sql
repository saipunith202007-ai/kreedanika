/*
  # Add Age Group Support and Admin Management

  1. Changes to Existing Tables
    - Add `age_group` column to `toys` table for filtering (e.g., "3-5", "6-8", "9+")
    
  2. New Tables
    - `categories`
      - `id` (uuid, primary key) - Unique identifier
      - `name` (text, unique) - Category name
      - `description` (text, nullable) - Category description
      - `created_at` (timestamptz) - Record creation timestamp
      
    - `admin_users`
      - `id` (uuid, primary key) - References auth.users
      - `email` (text, unique) - Admin email
      - `role` (text) - Admin role (e.g., "super_admin", "admin")
      - `created_at` (timestamptz) - Record creation timestamp

  3. Security
    - Enable RLS on new tables
    - Add policies for admin access only
    - Public can still read categories
    
  4. Important Notes
    - Age group added for filtering toys by age range
    - Categories table for dynamic category management
    - Admin users table for authentication
*/

-- Add age_group column to toys table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'toys' AND column_name = 'age_group'
  ) THEN
    ALTER TABLE toys ADD COLUMN age_group text;
  END IF;
END $$;

-- Create categories table
CREATE TABLE IF NOT EXISTS categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text UNIQUE NOT NULL,
  description text,
  created_at timestamptz DEFAULT now()
);

-- Create admin_users table
CREATE TABLE IF NOT EXISTS admin_users (
  id uuid PRIMARY KEY REFERENCES auth.users(id),
  email text UNIQUE NOT NULL,
  role text DEFAULT 'admin',
  created_at timestamptz DEFAULT now()
);

-- Enable RLS on categories
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;

-- Allow anyone to view categories
CREATE POLICY "Anyone can view categories"
  ON categories FOR SELECT
  TO anon, authenticated
  USING (true);

-- Only authenticated admins can manage categories
CREATE POLICY "Admins can insert categories"
  ON categories FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.id = auth.uid()
    )
  );

CREATE POLICY "Admins can update categories"
  ON categories FOR UPDATE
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

CREATE POLICY "Admins can delete categories"
  ON categories FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.id = auth.uid()
    )
  );

-- Enable RLS on admin_users
ALTER TABLE admin_users ENABLE ROW LEVEL SECURITY;

-- Only authenticated users can view their own admin status
CREATE POLICY "Users can view own admin status"
  ON admin_users FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

-- Update toys table policies for admin management
CREATE POLICY "Admins can insert toys"
  ON toys FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.id = auth.uid()
    )
  );

CREATE POLICY "Admins can update toys"
  ON toys FOR UPDATE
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

CREATE POLICY "Admins can delete toys"
  ON toys FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM admin_users
      WHERE admin_users.id = auth.uid()
    )
  );

-- Create index for age_group filtering
CREATE INDEX IF NOT EXISTS idx_toys_age_group ON toys(age_group);

-- Insert initial categories from existing toys
INSERT INTO categories (name, description)
SELECT DISTINCT category, 'Toys in the ' || category || ' category'
FROM toys
WHERE category IS NOT NULL
ON CONFLICT (name) DO NOTHING;