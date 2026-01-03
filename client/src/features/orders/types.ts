export type OrderStatus = 'PENDING' | 'ACCEPTED' | 'COMPLETED' | 'CANCELLED';

export interface OrderItem {
  id: string;
  orderId: string;
  dishId: string;
  quantity: number;
  price: number;
  note: string | null;
  dish: {
    id: string;
    name: string;
    image: string;
  };
}

export interface CustomerOrder {
  id: string;
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  totalPrice: number;
  status: OrderStatus;
  paymentMethod: string;
  userId: string | null;
  createdAt: string;
  updatedAt: string;
  items: OrderItem[];
}
