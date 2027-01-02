export type UserRole = 'customer' | 'admin';

export type Address = {
  id: string;
  label: string;
  recipientName: string;
  phone: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  isDefault: boolean;
};

export type User = {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string;
  role: UserRole;
  addresses: Address[];
  createdAt: string | Date;
};

export type ProductVariant = {
  id: string;
  type: 'color' | 'size';
  label: string;
  value: string;
  stock: number;
};

export type Product = {
  id: string;
  name?: string;
  title: string;
  description: string;
  price: number;
  originalPrice: number;
  discountPercent: number;
  category: string;
  imageUrl?: string;
  images: string[];
  variants: ProductVariant[];
  stock: number;
  soldCount: number;
  rating: number;
  reviewCount: number;
  isFlashDeal: boolean;
  flashDealEndsAt: string | Date;
};

export type OrderItem = {
  productId: string;
  title: string;
  image: string;
  quantity: number;
  price: number;
  variant?: ProductVariant;
};

export type OrderStatus = 'Pending' | 'Processing' | 'Shipped' | 'Delivered';

export type Order = {
  id: string;
  userId: string;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  total: number;
  status: OrderStatus;
  shippingAddress: Address;
  paymentIntentId: string;
  createdAt: string | Date;
};

export type Review = {
  id: string;
  productId: string;
  userId: string;
  userName: string;
  rating: number;
  comment: string;
  createdAt: string | Date;
};

export type Coupon = {
  code: string;
  discountPercent: number;
  minOrderAmount: number;
  expiresAt: string | Date;
  active: boolean;
};
