/*
  # Create Initial Admin User

  1. Purpose
    - Creates the initial admin user account for the Kreedanika platform
    - User: admin@kreedanika.com
    - Password: KreedanikaAdmin2024!
    
  2. Tables Modified
    - auth.users: Creates authentication user
    - admin_users: Grants admin privileges
    
  3. Security
    - User can change password after first login
    - Password is securely hashed by Supabase
    
  4. Important Notes
    - This is a one-time setup migration
    - User should change password immediately after first login
*/

-- Create the admin user using Supabase's auth functions
-- Note: We'll insert directly with a UUID and then the user needs to reset password through Supabase

DO $$
DECLARE
  admin_user_id uuid := gen_random_uuid();
  admin_email text := 'admin@kreedanika.com';
BEGIN
  -- Insert into auth.users if not exists
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE email = admin_email) THEN
    INSERT INTO auth.users (
      id,
      instance_id,
      email,
      encrypted_password,
      email_confirmed_at,
      created_at,
      updated_at,
      raw_app_meta_data,
      raw_user_meta_data,
      is_super_admin,
      role,
      aud,
      confirmation_token,
      recovery_token
    ) VALUES (
      admin_user_id,
      '00000000-0000-0000-0000-000000000000',
      admin_email,
      crypt('KreedanikaAdmin2024!', gen_salt('bf')),
      now(),
      now(),
      now(),
      '{"provider":"email","providers":["email"],"role":"admin"}',
      '{}',
      false,
      'authenticated',
      'authenticated',
      '',
      ''
    );
    
    -- Insert into admin_users table
    INSERT INTO admin_users (id, email, role)
    VALUES (admin_user_id, admin_email, 'super_admin')
    ON CONFLICT (id) DO NOTHING;
    
    RAISE NOTICE 'Admin user created successfully! Email: %, Password: KreedanikaAdmin2024!', admin_email;
  ELSE
    -- If user exists, just make sure they're in admin_users
    INSERT INTO admin_users (id, email, role)
    SELECT id, email, 'super_admin'
    FROM auth.users
    WHERE email = admin_email
    ON CONFLICT (id) DO UPDATE SET role = 'super_admin';
    
    RAISE NOTICE 'Admin user already exists. Updated admin_users table.';
  END IF;
END $$;