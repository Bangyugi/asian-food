// Shared types for Asian Food application

export enum Role {
  CUSTOMER = 'CUSTOMER',
  ADMIN = 'ADMIN',
}

export interface User {
  id: string;
  email: string;
  name: string;
  phone: string | null;
  role: Role;
  createdAt: Date;
  updatedAt: Date;
}

export interface UserCreateInput {
  email: string;
  password: string;
  name: string;
  phone?: string;
  role?: Role;
}

export interface UserLoginInput {
  email: string;
  password: string;
}

export interface AuthResponse {
  user: Omit<User, 'password'>;
  token: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

// Order types
export enum OrderStatus {
  PENDING = 'PENDING',
  ACCEPTED = 'ACCEPTED',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
}

export enum PaymentMethod {
  COD = 'COD',
}

export interface OrderItem {
  id: string;
  orderId: string;
  dishId: string;
  quantity: number;
  /** Price at time of order (Prisma Decimal serialized as string) */
  price: string | number;
  note: string | null;
}

export interface Order {
  id: string;
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  /** Total price (Prisma Decimal serialized as string) */
  totalPrice: string | number;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  userId: string | null;
  createdAt: Date;
  updatedAt: Date;
  items: OrderItem[];
}

export interface CreateOrderItemInput {
  dishId: string;
  quantity: number;
  price: number;
  note?: string;
}

export interface CreateOrderInput {
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  totalPrice: number;
  paymentMethod?: PaymentMethod;
  userId?: string;
  items: CreateOrderItemInput[];
}
