/*
  # Allow Admin User Creation

  1. Changes
    - Add policy to allow new admin users to be created
    - This is a temporary policy for initial setup
    
  2. Security
    - Policy allows inserting into admin_users table during signup
    - In production, this should be restricted to specific service accounts
*/

CREATE POLICY "Allow admin user creation during signup"
  ON admin_users FOR INSERT
  TO authenticated, anon
  WITH CHECK (true);