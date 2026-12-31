/*
# Add package weight and shipping dimensions to toys table

## Purpose
Delhivery's shipment creation API accepts package weight (in kg) and
dimensions (length, width, height in cm). Previously these were hardcoded
to 0.5 kg / 10x10x10 cm in the edge function. Now the admin can enter the
real package weight and dimensions per product, and those values are sent
to Delhivery when creating a shipment.

## Changes
Adds four new nullable numeric columns to the `toys` table:
- `package_weight`  — weight in kilograms (kg), e.g. 0.5
- `package_length`  — length in centimetres (cm), e.g. 20
- `package_width`   — width in centimetres (cm), e.g. 15
- `package_height`  — height in centimetres (cm), e.g. 10

All are nullable so existing products are unaffected. The edge function
falls back to safe defaults (0.5 kg / 10x10x10 cm) when a product has no
value set.

## Security
No RLS or policy changes — the `toys` table already has appropriate
policies in place. These columns inherit the existing table-level access.
*/

ALTER TABLE toys
  ADD COLUMN IF NOT EXISTS package_weight numeric DEFAULT 0.5,
  ADD COLUMN IF NOT EXISTS package_length numeric DEFAULT 10,
  ADD COLUMN IF NOT EXISTS package_width  numeric DEFAULT 10,
  ADD COLUMN IF NOT EXISTS package_height numeric DEFAULT 10;
