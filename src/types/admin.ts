export interface Category {
  id: string;
  name: string;
  description?: string;
  created_at: string;
}

export interface AdminUser {
  id: string;
  email: string;
  role: string;
  created_at: string;
}
