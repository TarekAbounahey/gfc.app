
export interface User {
  id: number;
  username: string;
  email: string;
  telephone: string;
  address: string;
  password?: string; // Should not be sent to frontend in a real app
  is_admin: boolean;
  price_group_id?: number | null;
}

export interface Supplier {
  id: number;
  name: string;
}

export interface Product {
  id: number;
  name: string;
  price: number;
  cost_price: number;
  supplier_id: number;
  category: string;
  image_url: string;
  vat_rate: number; // e.g., 0.20 for 20%
  description?: string;
}

export interface Category {
  id: number;
  name: string;
  parent_id?: number | null; // ID of the parent category, null if top-level
}

export interface CartItem {
  product_id: number;
  quantity: number;
}

export interface MyListItem {
  product_id: number;
  quantity: number;
}

export interface SpecialPrice {
  user_id: number;
  product_id: number;
  special_price: number;
}

export interface PriceGroup {
  id: number;
  name: string;
  discount_percentage: number; // e.g., 0.10 for 10%
}

export interface PriceGroupSpecialPrice {
  price_group_id: number;
  product_id: number;
  special_price: number;
}

export interface OrderItem {
    product_id: number;
    quantity: number;
    price: number; // price per item at time of order
}

export interface Order {
    id: number;
    user_id: number;
    total_amount: number;
    vat_amount: number;
    order_date: string; // ISO string
    items: OrderItem[];
}
