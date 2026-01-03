import { z } from 'zod';
import { Prisma } from '@prisma/client';
import prisma from '../../lib/prisma';
import { type Order as PrismaOrder, type OrderItem as PrismaOrderItem, OrderStatus } from '@prisma/client';
import {getIO} from "../../lib/socket"

/** Custom error for invalid dish references */
export class InvalidDishError extends Error {
  constructor(dishId: string) {
    super(`Dish not found: ${dishId}`);
    this.name = 'InvalidDishError';
  }
}

// Zod schemas for validation
const createOrderItemSchema = z.object({
  dishId: z.string().uuid('Invalid dish ID format'),
  quantity: z.number().int().positive('Quantity must be a positive integer'),
  price: z.number().positive('Price must be positive'),
  note: z.string().optional(),
});

const orderIdSchema = z.string().uuid('Invalid order ID format');

const updateOrderStatusSchema = z.object({
  orderId: orderIdSchema,
  status: z.enum(['ACCEPTED', 'COMPLETED', 'CANCELLED'], {
    errorMap: () => ({ message: 'Status must be ACCEPTED, COMPLETED, or CANCELLED' }),
  }),
});

export type UpdateOrderStatusInput = z.infer<typeof updateOrderStatusSchema>;

const createOrderInputSchema = z.object({
  customerName: z.string().min(1, 'Customer name is required'),
  customerPhone: z
    .string()
    .min(1, 'Customer phone is required')
    .regex(
      /^(\+?[1-9]\d{0,2})?[0-9]{9,12}$/,
      'Invalid phone number format (10-15 digits, optional country code starting with non-zero)'
    ),
  deliveryAddress: z.string().min(1, 'Delivery address is required'),
  totalPrice: z.number().positive('Total price must be positive'),
  paymentMethod: z.enum(['COD']).optional().default('COD'),
  userId: z.string().uuid('Invalid user ID format').optional(),
  items: z.array(createOrderItemSchema).min(1, 'At least one item is required'),
});

export type CreateOrderInput = z.infer<typeof createOrderInputSchema>;

export interface OrderWithItems extends PrismaOrder {
  items: PrismaOrderItem[];
}

export interface OrderItemWithDish extends PrismaOrderItem {
  dish: {
    id: string;
    name: string;
    image: string;
  };
}

export interface OrderWithItemsAndDish extends PrismaOrder {
  items: OrderItemWithDish[];
}

export interface OrderSummary {
  orderCount: number;
  totalRevenue: number;
}

export interface PaginationParams {
  page?: number;
  limit?: number;
}

export interface PaginatedOrderHistory {
  orders: OrderWithItemsAndDish[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface CustomerOrderSummary {
  id: string;
  createdAt: Date;
  totalPrice: number;
  status: string;
  itemCount: number;
}

export interface PaginatedCustomerOrders {
  orders: CustomerOrderSummary[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export class OrderService {
  /**
   * Retrieves an order by ID with items and dish details
   * @param id - The order ID (must be valid UUID format)
   * @returns The order with items and dish details, or null if not found
   * @throws ZodError if ID format is invalid
   */
  async getOrderById(id: string): Promise<OrderWithItemsAndDish | null> {
    // Validate UUID format before querying database
    const validatedId = orderIdSchema.parse(id);

    const order = await prisma.order.findUnique({
      where: { id: validatedId },
      include: {
        items: {
          include: {
            dish: {
              select: {
                id: true,
                name: true,
                image: true,
              },
            },
          },
        },
      },
    });

    return order;
  }

  /**
   * Retrieves all active orders (excluding COMPLETED and CANCELLED)
   * Ordered by creation time, newest first
   * @returns Array of active orders with items and dish details
   */
  async getActiveOrders(): Promise<OrderWithItemsAndDish[]> {
    const orders = await prisma.order.findMany({
      where: {
        status: {
          notIn: ['COMPLETED', 'CANCELLED'],
        },
      },
      include: {
        items: {
          include: {
            dish: {
              select: {
                id: true,
                name: true,
                image: true,
              },
            },
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return orders;
  }

  /**
   * Validates the create order input using Zod schema
   * @param input - The raw input to validate
   * @returns Validated and typed input
   * @throws ZodError if validation fails
   */
  validateCreateOrderInput(input: unknown): CreateOrderInput {
    return createOrderInputSchema.parse(input);
  }

  /**
   * Creates a new order with items using a Prisma transaction
   * Ensures atomic creation - both Order and OrderItems succeed or fail together
   *
   * @param input - Validated create order input
   * @returns The created order with its items
   */
  async createOrder(input: CreateOrderInput): Promise<OrderWithItems> {
    // Validate input
    const validatedInput = this.validateCreateOrderInput(input);

    const {
      customerName,
      customerPhone,
      deliveryAddress,
      totalPrice,
      paymentMethod,
      userId,
      items,
    } = validatedInput;

    try {
      // Use interactive transaction to ensure atomicity
      const order = await prisma.$transaction(async (tx) => {
        // Create the order
        const createdOrder = await tx.order.create({
          data: {
            customerName,
            customerPhone,
            deliveryAddress,
            totalPrice,
            paymentMethod,
            userId,
            // status defaults to PENDING in schema
          },
        });

        // Create order items with price snapshot
        const orderItems = await Promise.all(
          items.map((item) =>
            tx.orderItem.create({
              data: {
                orderId: createdOrder.id,
                dishId: item.dishId,
                quantity: item.quantity,
                price: item.price, // Price at time of order (snapshot)
                note: item.note,
              },
            })
          )
        );

        // Return order with items
        return {
          ...createdOrder,
          items: orderItems,
        };
      });

      try {
        const io = getIO();
        const fullOrder = await this.getOrderById(order.id);
        // Corrected event name to match client listener (snake_case)
        io.emit("new_order", fullOrder);
      } catch (error) {
        console.error("Failed to emit new order:", error);
      }

      return order;
    } catch (error) {
      // Handle foreign key constraint violation (invalid dishId)
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2003'
      ) {
        // Extract the failing dishId from items (best effort)
        const failingField = error.meta?.field_name as string | undefined;
        if (failingField?.includes('dishId')) {
          throw new InvalidDishError('one or more dish IDs');
        }
      }
      throw error;
    }
  }

  /**
   * Updates an order's status
   * @param orderId - The order ID to update
   * @param status - The new status (ACCEPTED, COMPLETED, or CANCELLED)
   * @returns The updated order with items and dish details
   * @throws ZodError if validation fails
   */
  async updateOrderStatus(orderId: string, status: string): Promise<OrderWithItemsAndDish> {
    // Validate input
    const validated = updateOrderStatusSchema.parse({ orderId, status });

    const order = await prisma.order.update({
      where: { id: validated.orderId },
      data: { status: validated.status as OrderStatus },
      include: {
        items: {
          include: {
            dish: {
              select: {
                id: true,
                name: true,
                image: true,
              },
            },
          },
        },
      },
    });

    try {
      const io = getIO();
      io.emit("order-status-updated", order);

    }catch(error){
      console.error("Failed to emit order status update:", error);
    }

    return order;
  }

  /**
   * Get order summary (count and total revenue) for completed orders on a given date
   * @param dateString - Optional date string in YYYY-MM-DD format. Defaults to today.
   * @returns Order count and total revenue for completed orders
   */
  async getOrderSummary(dateString?: string): Promise<OrderSummary> {
    // Parse date or use today
    const targetDate = dateString ? new Date(dateString) : new Date();

    // Set start of day (00:00:00)
    const startOfDay = new Date(targetDate);
    startOfDay.setHours(0, 0, 0, 0);

    // Set end of day (next day 00:00:00)
    const endOfDay = new Date(startOfDay);
    endOfDay.setDate(endOfDay.getDate() + 1);

    const result = await prisma.order.aggregate({
      where: {
        status: 'COMPLETED',
        createdAt: {
          gte: startOfDay,
          lt: endOfDay,
        },
      },
      _count: { id: true },
      _sum: { totalPrice: true },
    });

    return {
      orderCount: result._count.id,
      totalRevenue: result._sum.totalPrice ? Number(result._sum.totalPrice) : 0,
    };
  }

  /**
   * Get paginated order history (COMPLETED and CANCELLED orders only)
   * @param params - Pagination parameters (page, limit)
   * @returns Paginated list of history orders with pagination metadata
   */
  async getOrderHistory(params?: PaginationParams): Promise<PaginatedOrderHistory> {
    const page = params?.page ?? 1;
    const limit = params?.limit ?? 20;
    const skip = (page - 1) * limit;

    const whereClause = {
      status: {
        in: [OrderStatus.COMPLETED, OrderStatus.CANCELLED],
      },
    };

    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        where: whereClause,
        include: {
          items: {
            include: {
              dish: {
                select: {
                  id: true,
                  name: true,
                  image: true,
                },
              },
            },
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
        skip,
        take: limit,
      }),
      prisma.order.count({ where: whereClause }),
    ]);

    return {
      orders,
      pagination: {
        page,
        limit,
        total,
        totalPages: total > 0 ? Math.ceil(total / limit) : 0,
      },
    };
  }

  /**
   * Get paginated order history for a specific customer
   * Returns orders sorted by createdAt descending (newest first)
   * @param userId - The customer's user ID
   * @param params - Pagination parameters (page, limit)
   * @returns Paginated list of customer orders with itemCount
   */
  async getCustomerOrders(userId: string, params?: PaginationParams): Promise<PaginatedCustomerOrders> {
    const page = params?.page ?? 1;
    const limit = params?.limit ?? 20;
    const skip = (page - 1) * limit;

    const whereClause = { userId };

    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        where: whereClause,
        include: {
          _count: { select: { items: true } },
        },
        orderBy: {
          createdAt: 'desc',
        },
        skip,
        take: limit,
      }),
      prisma.order.count({ where: whereClause }),
    ]);

    // Map to CustomerOrderSummary format with itemCount
    // Convert Prisma Decimal to number for JSON serialization
    const mappedOrders: CustomerOrderSummary[] = orders.map((order) => ({
      id: order.id,
      createdAt: order.createdAt,
      totalPrice: Number(order.totalPrice),
      status: order.status,
      itemCount: order._count.items,
    }));

    return {
      orders: mappedOrders,
      pagination: {
        page,
        limit,
        total,
        totalPages: total > 0 ? Math.ceil(total / limit) : 0,
      },
    };
  }
}

export const orderService = new OrderService();