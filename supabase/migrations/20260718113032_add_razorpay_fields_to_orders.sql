/*
# Add Razorpay payment fields to orders table

## Purpose
Stores Razorpay payment details so orders can be linked to Razorpay payments
and verified server-side.

## Modified Tables
- `orders`
  - `razorpay_order_id` (text) — Razorpay order ID returned by create-order endpoint
  - `razorpay_payment_id` (text) — Razorpay payment ID returned after successful payment
  - `razorpay_signature` (text) — HMAC signature verified server-side

## Security
- No RLS policy changes. Existing policies on `orders` continue to apply.
- The new columns are only writable via the service role (edge functions) or
  by the owning user through existing INSERT/UPDATE policies.

## Important Notes
1. All three columns are nullable so existing Cash-on-Delivery orders are unaffected.
2. No data is lost — this is purely additive.
*/

ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS razorpay_order_id text,
  ADD COLUMN IF NOT EXISTS razorpay_payment_id text,
  ADD COLUMN IF NOT EXISTS razorpay_signature text;
