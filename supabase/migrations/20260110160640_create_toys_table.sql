/*
  # Create Toys E-commerce Database Schema

  1. New Tables
    - `toys`
      - `id` (uuid, primary key) - Unique identifier for each toy
      - `name` (text) - Product name
      - `brand` (text) - Manufacturer/brand name
      - `price` (numeric) - MSRP in USD
      - `discount_price` (numeric, nullable) - Discounted price if applicable
      - `age_range` (text) - Age recommendation (e.g., "Ages 4+")
      - `description` (text) - Product description highlighting features and benefits
      - `image_url` (text) - Product image URL
      - `category` (text) - Product category (e.g., "Interactive", "Plush", "Dollhouse")
      - `features` (jsonb) - Array of feature bullet points
      - `dimensions` (text, nullable) - Product dimensions
      - `materials` (text, nullable) - Materials used
      - `amazon_link` (text, nullable) - Amazon affiliate link
      - `flipkart_link` (text, nullable) - Flipkart affiliate link
      - `is_featured` (boolean) - Whether to feature on homepage
      - `stock_status` (text) - Inventory status (e.g., "In Stock", "Low Stock", "Out of Stock")
      - `rating` (numeric, nullable) - Average customer rating (0-5)
      - `review_count` (integer) - Number of reviews
      - `created_at` (timestamptz) - Record creation timestamp
      - `updated_at` (timestamptz) - Last update timestamp

  2. Security
    - Enable RLS on `toys` table
    - Add policy for public read access (products are publicly viewable)
    - Future admin policies can be added for insert/update/delete operations

  3. Important Notes
    - This schema supports a full-featured e-commerce toy catalog
    - JSONB used for features array to allow flexible product attributes
    - Separate fields for Amazon and Flipkart for geolocation-based affiliate links
    - Rating and review count included for future review system integration
*/

CREATE TABLE IF NOT EXISTS toys (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  brand text NOT NULL,
  price numeric(10, 2) NOT NULL,
  discount_price numeric(10, 2),
  age_range text NOT NULL,
  description text NOT NULL,
  image_url text NOT NULL,
  category text NOT NULL,
  features jsonb DEFAULT '[]'::jsonb,
  dimensions text,
  materials text,
  amazon_link text,
  flipkart_link text,
  is_featured boolean DEFAULT false,
  stock_status text DEFAULT 'In Stock',
  rating numeric(2, 1) CHECK (rating >= 0 AND rating <= 5),
  review_count integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE toys ENABLE ROW LEVEL SECURITY;

-- Allow public read access to all toys (products are publicly viewable)
CREATE POLICY "Anyone can view toys"
  ON toys FOR SELECT
  TO anon
  USING (true);

-- Allow authenticated users to view toys
CREATE POLICY "Authenticated users can view toys"
  ON toys FOR SELECT
  TO authenticated
  USING (true);

-- Create index for faster queries on featured products
CREATE INDEX IF NOT EXISTS idx_toys_featured ON toys(is_featured) WHERE is_featured = true;

-- Create index for category filtering
CREATE INDEX IF NOT EXISTS idx_toys_category ON toys(category);

-- Create index for price sorting
CREATE INDEX IF NOT EXISTS idx_toys_price ON toys(price);