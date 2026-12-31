/*
# Add Razorpay payment statuses to orders check constraint

## Purpose
The orders.status column has a CHECK constraint that only allows:
Pending, Confirmed, Shipped, Delivered, Cancelled.
Razorpay integration needs two additional statuses:
- 'Awaiting Payment' — order created, Razorpay payment pending
- 'Paid' — payment verified, awaiting fulfillment

## Modified Tables
- `orders` — status CHECK constraint updated to include the two new values.

## Security
- No RLS changes. Existing policies continue to apply.

## Important Notes
1. This is non-destructive — only adds allowed values, doesn't remove existing ones.
2. Existing COD orders with 'Pending' status are unaffected.
*/

ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_status_check;

ALTER TABLE orders ADD CONSTRAINT orders_status_check
  CHECK (status = ANY (ARRAY['Pending'::text, 'Confirmed'::text, 'Shipped'::text, 'Delivered'::text, 'Cancelled'::text, 'Awaiting Payment'::text, 'Paid'::text]));
