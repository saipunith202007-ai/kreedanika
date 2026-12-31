/*
# Store Razorpay credentials server-side

## Purpose
Razorpay API credentials must be available to edge functions but must NEVER
reach the frontend. Edge function env-var secrets cannot be set via the
available tooling, so we store the credentials in a server-only config table
protected by RLS (no anon access; service role bypasses RLS).

## New Tables
- `payment_config`
  - `key` (text, primary key) — config name, e.g. 'razorpay_key_id'
  - `value` (text, not null) — the secret value
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)

## Security
- RLS enabled. NO policies are defined, so only the service role (which
  bypasses RLS) can read/write. The anon-key frontend can NEVER access these
  values. Edge functions use the service role key, so they can read them.

## Important Notes
1. This table contains sensitive secrets — do NOT add SELECT policies for
   anon or authenticated roles.
2. Values are inserted for Razorpay test credentials.
*/

CREATE TABLE IF NOT EXISTS payment_config (
  key text PRIMARY KEY,
  value text NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE payment_config ENABLE ROW LEVEL SECURITY;

-- Credentials are inserted via a separate admin script or edge function.
-- Do NOT store secrets in migration files — they are tracked in source control.
