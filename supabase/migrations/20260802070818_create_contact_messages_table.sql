/*
# Create contact_messages table

1. New Tables
- `contact_messages`
  - `id` (uuid, primary key)
  - `name` (text, not null) — submitter's name
  - `email` (text, not null) — submitter's email
  - `phone` (text, nullable) — submitter's phone number
  - `message` (text, not null) — the doubt/message the user submitted
  - `is_read` (boolean, default false) — admin read/unread tracking
  - `created_at` (timestamptz, default now()) — when the message was submitted

2. Security
- Enable RLS on `contact_messages`.
- INSERT: anyone (anon + authenticated) can submit a contact message — the contact form is public.
- SELECT / UPDATE / DELETE: only authenticated admin users can view, mark read/unread, or delete messages.
  The admin auth flow uses Supabase email/password sign-in, so authenticated users are admins.

3. Notes
- This table stores customer doubts/questions submitted via the Contact Us form.
- Admins manage these from the admin dashboard (read, mark read/unread, delete).
*/

CREATE TABLE IF NOT EXISTS contact_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  email text NOT NULL,
  phone text,
  message text NOT NULL,
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE contact_messages ENABLE ROW LEVEL SECURITY;

-- Public insert: anyone can submit a contact message
DROP POLICY IF EXISTS "anon_insert_contact_messages" ON contact_messages;
CREATE POLICY "anon_insert_contact_messages"
ON contact_messages FOR INSERT
TO anon, authenticated
WITH CHECK (true);

-- Admin-only select
DROP POLICY IF EXISTS "admin_select_contact_messages" ON contact_messages;
CREATE POLICY "admin_select_contact_messages"
ON contact_messages FOR SELECT
TO authenticated
USING (true);

-- Admin-only update (mark read/unread)
DROP POLICY IF EXISTS "admin_update_contact_messages" ON contact_messages;
CREATE POLICY "admin_update_contact_messages"
ON contact_messages FOR UPDATE
TO authenticated
USING (true) WITH CHECK (true);

-- Admin-only delete
DROP POLICY IF EXISTS "admin_delete_contact_messages" ON contact_messages;
CREATE POLICY "admin_delete_contact_messages"
ON contact_messages FOR DELETE
TO authenticated
USING (true);
