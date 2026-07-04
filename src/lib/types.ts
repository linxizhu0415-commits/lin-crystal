export type BeadCategory =
  | "Rose Quartz"
  | "Amethyst"
  | "Tiger Eye"
  | "Agate"
  | "Fluorite"
  | "Accessory"
  | "Other";

export type Bead = {
  id: string;
  name: string;
  english_name: string;
  image_url: string | null;
  image_path: string | null;
  size_mm: number;
  unit_price_bhd: number;
  stock_quantity: number;
  category: BeadCategory;
  effects: string;
  active: boolean;
  created_at: string;
  updated_at: string;
};

export type DesignItem = {
  bead_id: string;
  position: number;
};

export type OrderStatus = "new" | "making" | "completed" | "cancelled";

export type OrderItem = {
  id: string;
  order_id: string;
  bead_id: string | null;
  bead_name: string;
  bead_english_name: string;
  bead_image_url: string | null;
  category: string;
  size_mm: number;
  unit_price_bhd: number;
  quantity: number;
  position: number;
};

export type Order = {
  id: string;
  order_number: string;
  customer_name: string;
  customer_phone: string;
  notes: string | null;
  status: OrderStatus;
  bead_total_bhd: number;
  handmade_fee_bhd: number;
  total_bhd: number;
  design_share_slug: string | null;
  created_at: string;
  order_items?: OrderItem[];
};

export type PriceLine = {
  bead: Bead;
  quantity: number;
  subtotal: number;
};
