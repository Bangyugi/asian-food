import axios from "axios";
import { useAuthStore } from "../stores/authStore";

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:3001/api";

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Request interceptor: Tự động đính kèm token vào mọi request
api.interceptors.request.use(
  (config) => {
    const token = useAuthStore.getState().token;
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor: Tự động logout nếu token hết hạn (401)
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token không hợp lệ hoặc hết hạn -> Xóa state và logout ngay lập tức
      useAuthStore.getState().logout();
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authApi = {
  register: async (data: {
    email: string;
    password: string;
    name: string;
    phone?: string;
  }) => {
    const response = await api.post("/auth/register", data);
    return response.data;
  },

  login: async (data: { email: string; password: string }) => {
    const response = await api.post("/auth/login", data);
    return response.data;
  },

  me: async () => {
    const response = await api.get("/auth/me");
    return response.data;
  },
};

// Users API
export const usersApi = {
  getProfile: async () => {
    const response = await api.get("/users/profile");
    return response.data;
  },

  updateProfile: async (data: { name?: string; phone?: string | null }) => {
    const response = await api.patch("/users/profile", data);
    return response.data;
  },
};

// Dishes API
export const dishesApi = {
  getAll: async (category?: string) => {
    const params = category && category !== "ALL" ? { category } : {};
    const response = await api.get("/dishes", { params });
    return response.data;
  },
};

// Admin Dishes API
export interface CreateDishData {
  name: string;
  description: string;
  price: number;
  category: "NOODLES" | "RICE" | "APPETIZERS" | "SOUPS" | "DESSERTS" | "DRINKS";
  image: string;
  isAvailable?: boolean;
}

export const adminDishesApi = {
  create: async (data: CreateDishData) => {
    const response = await api.post("/admin/dishes", data);
    return response.data;
  },

  update: async (id: string, data: Partial<CreateDishData>) => {
    const response = await api.put(`/admin/dishes/${id}`, data);
    return response.data;
  },

  delete: async (id: string) => {
    const response = await api.delete(`/admin/dishes/${id}`);
    return response.data;
  },

  toggleAvailability: async (id: string, isAvailable: boolean) => {
    const response = await api.patch(`/admin/dishes/${id}/availability`, {
      isAvailable,
    });
    return response.data;
  },
};

// Orders API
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
  status: "PENDING" | "ACCEPTED" | "COMPLETED" | "CANCELLED";
  paymentMethod: string;
  userId: string | null;
  createdAt: string;
  updatedAt: string;
  items: OrderItem[];
}

export interface CustomerOrdersResponse {
  success: boolean;
  data: CustomerOrder[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface CreateOrderInput {
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  totalPrice: number;
  paymentMethod?: "COD";
  userId?: string;
  items: Array<{
    dishId: string;
    quantity: number;
    price: number;
    note?: string;
  }>;
}

export const ordersApi = {
  getById: async (id: string) => {
    const response = await api.get(`/orders/${id}`);
    return response.data;
  },

  create: async (data: CreateOrderInput) => {
    const response = await api.post("/orders", data);
    return response.data;
  },

  getUserOrders: async (): Promise<CustomerOrdersResponse> => {
    const response = await api.get("/orders");
    return response.data;
  },
};

// Admin Orders API
export const adminOrdersApi = {
  getActiveOrders: async () => {
    const response = await api.get("/admin/orders");
    return response.data;
  },

  updateOrderStatus: async (
    orderId: string,
    status: "ACCEPTED" | "COMPLETED" | "CANCELLED"
  ) => {
    const response = await api.patch(`/admin/orders/${orderId}/status`, {
      status,
    });
    return response.data;
  },

  getOrderSummary: async (date?: string) => {
    const params = date ? { date } : {};
    const response = await api.get("/admin/orders/summary", { params });
    return response.data;
  },

  getOrderHistory: async (page: number = 1, limit: number = 20) => {
    const response = await api.get("/admin/orders/history", {
      params: { page, limit },
    });
    return response.data;
  },
};

export default api;
