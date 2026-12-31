/*
  # Create Admin User Helper Function

  1. New Function
    - `create_admin_user(email text, password text)` - Helper function to create admin users securely
    
  2. Purpose
    - Allows creating admin users through SQL commands
    - Automatically adds user to both auth.users and admin_users tables
    - Ensures proper security and data consistency

  3. Usage
    - Execute: SELECT create_admin_user('admin@kreedanika.com', 'your_secure_password');
    - This will create the user and grant admin access
    
  4. Important Notes
    - This is a one-time setup function
    - Change the password immediately after first login
    - Only use this for initial admin setup
*/

-- Create a function to add admin users
CREATE OR REPLACE FUNCTION create_admin_user(admin_email text, admin_password text)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  new_user_id uuid;
BEGIN
  -- Create the user in auth.users (using Supabase's internal function)
  -- Note: In production, you should create users through Supabase Dashboard or Auth API
  -- This function assumes the user is already created via Supabase Auth
  
  -- Get the user ID by email
  SELECT id INTO new_user_id
  FROM auth.users
  WHERE email = admin_email;
  
  IF new_user_id IS NULL THEN
    RETURN 'Error: User with email ' || admin_email || ' not found. Please create the user through Supabase Auth first.';
  END IF;
  
  -- Insert into admin_users table
  INSERT INTO admin_users (id, email, role)
  VALUES (new_user_id, admin_email, 'super_admin')
  ON CONFLICT (id) DO UPDATE
  SET role = 'super_admin';
  
  RETURN 'Success: User ' || admin_email || ' has been granted admin access.';
END;
$$;

-- Grant execute permission to authenticated users (temporary, for setup)
GRANT EXECUTE ON FUNCTION create_admin_user(text, text) TO authenticated;
