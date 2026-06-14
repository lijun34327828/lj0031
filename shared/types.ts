export type PartCategory = 'accessory' | 'pendant' | 'rope';

export interface Part {
  id: string;
  name: string;
  category: PartCategory;
  price: number;
  stock: number;
  warningThreshold: number;
  image: string;
  description: string;
  color?: string;
  material?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Product {
  id: string;
  name: string;
  category: string;
  price: number;
  stock: number;
  images: string[];
  description: string;
  specs: { name: string; value: string }[];
  sales: number;
  isHot: boolean;
  createdAt: string;
}

export interface CustomTemplate {
  id: string;
  name: string;
  accessoryId: string;
  pendantId: string;
  ropeId: string;
  totalPrice: number;
  isPublished: boolean;
  createdAt: string;
}

export interface CartItem {
  id: string;
  type: 'product' | 'custom';
  productId?: string;
  customConfig?: {
    accessoryId: string;
    pendantId: string;
    ropeId: string;
  };
  name: string;
  image: string;
  price: number;
  quantity: number;
  addedAt: string;
}

export type OrderStatus =
  | 'pending_making'
  | 'making'
  | 'pending_shipment'
  | 'shipped'
  | 'delivered'
  | 'refunding'
  | 'refunded'
  | 'cancelled';

export interface OrderItem {
  type: 'product' | 'custom';
  productId?: string;
  customConfig?: {
    accessoryId: string;
    pendantId: string;
    ropeId: string;
  };
  name: string;
  image: string;
  price: number;
  quantity: number;
}

export interface Logistics {
  company: string;
  trackingNo: string;
  timeline: { time: string; status: string; location?: string }[];
}

export interface AfterSales {
  reason: string;
  description: string;
  status: 'pending' | 'processing' | 'resolved' | 'rejected';
  messages: { sender: 'user' | 'admin'; content: string; time: string }[];
  createdAt: string;
}

export interface Order {
  id: string;
  orderNo: string;
  userId: string;
  items: OrderItem[];
  totalAmount: number;
  status: OrderStatus;
  logistics?: Logistics;
  afterSales?: AfterSales;
  address: {
    name: string;
    phone: string;
    address: string;
  };
  createdAt: string;
  updatedAt: string;
}

export interface User {
  id: string;
  username: string;
  role: 'user' | 'admin';
  createdAt: string;
}

export interface DashboardStats {
  todayOrders: number;
  todaySales: number;
  lowStockCount: number;
  pendingOrders: number;
  salesTrend: { date: string; amount: number }[];
  categorySales: { category: string; amount: number }[];
}
