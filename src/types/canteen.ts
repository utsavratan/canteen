export type UserRole = 'admin' | 'staff' | 'student';
export type FoodCategory = 'breakfast' | 'lunch' | 'snacks' | 'drinks';
export type OrderStatus = 'preparing' | 'ready' | 'completed';
export type PaymentMethod = 'cash' | 'upi';
export type PaymentStatus = 'paid' | 'pending';

export interface MenuItem {
  id: string;
  name: string;
  description: string;
  price: number;
  category: FoodCategory;
  image_url: string | null;
  available: boolean;
  is_special: boolean;
  prep_time: number;
  stock: number;
  low_stock_threshold: number;
  created_at: string;
  updated_at: string;
}

export interface CartItem {
  item: MenuItem;
  quantity: number;
}

export interface Order {
  id: string;
  token_number: number;
  user_id: string | null;
  customer_name: string;
  status: OrderStatus;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  total: number;
  created_at: string;
  updated_at: string;
}

export interface OrderItem {
  id: string;
  order_id: string;
  menu_item_id: string | null;
  item_name: string;
  quantity: number;
  price: number;
}

export interface OrderWithItems extends Order {
  items: OrderItem[];
}

export interface Profile {
  id: string;
  user_id: string;
  display_name: string;
  avatar_url: string | null;
  created_at: string;
}

export const CATEGORY_LABELS: Record<FoodCategory, string> = {
  breakfast: '🌅 Breakfast',
  lunch: '🍛 Lunch',
  snacks: '🍟 Snacks',
  drinks: '🥤 Drinks',
};

export const CATEGORY_EMOJI: Record<FoodCategory, string> = {
  breakfast: '🌅',
  lunch: '🍛',
  snacks: '🍟',
  drinks: '🥤',
};

export const STATUS_LABELS: Record<OrderStatus, string> = {
  preparing: 'Preparing',
  ready: 'Ready',
  completed: 'Completed',
};
