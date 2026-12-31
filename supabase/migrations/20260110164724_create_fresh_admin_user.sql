/*
  # Create Fresh Admin User

  1. Changes
    - Delete existing admin user (if any)
    - Create new admin user with credentials
    - Add to admin_users table
  
  2. Credentials
    - Email: admin@toystore.com
    - Password: Admin123!@#
    
  3. Security
    - RLS policies are maintained
    - User is created with proper admin role
*/

-- Delete existing admin users
DELETE FROM admin_users WHERE email = 'admin@kreedanika.com';
DELETE FROM auth.users WHERE email = 'admin@kreedanika.com';

-- Create new admin user in auth.users
INSERT INTO auth.users (
  id,
  instance_id,
  email,
  encrypted_password,
  email_confirmed_at,
  role,
  aud,
  created_at,
  updated_at,
  raw_app_meta_data,
  raw_user_meta_data,
  is_super_admin
)
VALUES (
  gen_random_uuid(),
  '00000000-0000-0000-0000-000000000000',
  'admin@toystore.com',
  crypt('Admin123!@#', gen_salt('bf')),
  now(),
  'authenticated',
  'authenticated',
  now(),
  now(),
  '{"provider":"email","providers":["email"]}',
  '{}',
  false
);

-- Temporarily disable RLS to insert admin record
ALTER TABLE admin_users DISABLE ROW LEVEL SECURITY;

-- Add to admin_users table
INSERT INTO admin_users (id, email, role)
SELECT id, email, 'super_admin'
FROM auth.users
WHERE email = 'admin@toystore.com';

-- Re-enable RLS
ALTER TABLE admin_users ENABLE ROW LEVEL SECURITY;
