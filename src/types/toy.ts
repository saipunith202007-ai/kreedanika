export interface Review {
  id: string;
  toy_id: string;
  user_id: string;
  user_email: string | null;
  user_name: string | null;
  rating: number;
  title: string | null;
  body: string | null;
  is_approved: boolean;
  created_at: string;
  updated_at: string;
}

export interface ToyImage {
  id: string;
  toy_id: string;
  image_url: string;
  display_order: number;
  created_at: string;
}

export interface Toy {
  id: string;
  name: string;
  brand: string;
  price: number;
  discount_price?: number;
  age_range: string;
  description: string;
  image_url: string;
  category: string;
  features: string[];
  dimensions?: string;
  materials?: string;
  amazon_link?: string;
  flipkart_link?: string;
  is_featured: boolean;
  stock_status: string;
  stock_quantity?: number;
  rating?: number;
  review_count: number;
  package_weight?: number;
  package_length?: number;
  package_width?: number;
  package_height?: number;
  display_order?: number;
  created_at: string;
  updated_at: string;
  images?: ToyImage[];
}
