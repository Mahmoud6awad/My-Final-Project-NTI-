export interface Category {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  image?: string;
}

export interface Product {
  _id: string;
  name: string;
  slug?: string;
  description: string;
  price: number;
  quantity: number;
  image: string;
  categoryId: Category | string;
  isFeatured: boolean;
  isActive?: boolean;
  createdAt?: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface StoreSettings {
  storeName: string;
  storePhone: string;
  deliveryFee: number;
  deliveryTime: string;
  deliveryAreas: string;
  lowStockThreshold?: number;
}

export type OrderStatus =
  | 'Pending Confirmation'
  | 'Confirmed'
  | 'Preparing'
  | 'Out for Delivery'
  | 'Delivered'
  | 'Cancelled';

export interface OrderItem {
  productId?: string;
  productName: string;
  productImage?: string;
  unitPrice: number;
  quantity: number;
  lineSubtotal: number;
}

export interface Order {
  _id: string;
  orderNumber: string;
  customerName: string;
  phone: string;
  alternatePhone?: string;
  city?: string;
  area: string;
  address?: string;
  deliveryInstructions?: string;
  subtotal?: number;
  deliveryFee?: number;
  total: number;
  status: OrderStatus | string;
  createdAt: string;
  acceptedEmailSentAt?: string | null;
  customerDeliveryConfirmedAt?: string | null;
  items: OrderItem[];
}

export interface DashboardStats {
  products: number;
  categories: number;
  totalOrders: number;
  pendingOrders: number;
  confirmedOrders: number;
  preparingOrders?: number;
  outForDeliveryOrders?: number;
  deliveredOrders: number;
  cancelledOrders?: number;
  lowStock: number;
  lowStockThreshold?: number;
  lowStockProducts?: Array<Pick<Product, '_id' | 'name' | 'quantity' | 'price' | 'image'>>;
  totalSales?: number;
  recentOrders: Order[];
}

export interface ManagerAccount {
  id: string;
  email: string;
}
