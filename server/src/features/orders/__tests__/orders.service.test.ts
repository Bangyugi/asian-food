import { describe, it, expect, beforeEach, vi, type Mock } from 'vitest';
import { ZodError } from 'zod';

// Mock Prisma
vi.mock('../../../lib/prisma', () => ({
  default: {
    $transaction: vi.fn(),
    order: {
      create: vi.fn(),
      findUnique: vi.fn(),
      findMany: vi.fn(),
      update: vi.fn(),
      aggregate: vi.fn(),
      count: vi.fn(),
    },
    orderItem: {
      create: vi.fn(),
    },
  },
}));

import prisma from '../../../lib/prisma';
import { OrderService, type CreateOrderInput } from '../orders.service';

const mockPrisma = vi.mocked(prisma);

describe('OrderService', () => {
  let orderService: OrderService;

  const validOrderInput: CreateOrderInput = {
    customerName: 'John Doe',
    customerPhone: '+1234567890',
    deliveryAddress: '123 Main St, City',
    totalPrice: 25.98,
    paymentMethod: 'COD',
    items: [
      {
        dishId: '550e8400-e29b-41d4-a716-446655440000',
        quantity: 2,
        price: 12.99,
        note: 'Extra spicy',
      },
    ],
  };

  const mockCreatedOrder = {
    id: '660e8400-e29b-41d4-a716-446655440000',
    customerName: 'John Doe',
    customerPhone: '+1234567890',
    deliveryAddress: '123 Main St, City',
    totalPrice: 25.98,
    status: 'PENDING',
    paymentMethod: 'COD',
    userId: null,
    createdAt: new Date('2025-01-01'),
    updatedAt: new Date('2025-01-01'),
  };

  const mockCreatedOrderItem = {
    id: '770e8400-e29b-41d4-a716-446655440000',
    orderId: '660e8400-e29b-41d4-a716-446655440000',
    dishId: '550e8400-e29b-41d4-a716-446655440000',
    quantity: 2,
    price: 12.99,
    note: 'Extra spicy',
  };

  beforeEach(() => {
    vi.clearAllMocks();
    orderService = new OrderService();
  });

  describe('validateCreateOrderInput', () => {
    it('should validate correct input', () => {
      const result = orderService.validateCreateOrderInput(validOrderInput);

      expect(result).toEqual(validOrderInput);
    });

    it('should reject empty customer name', () => {
      const invalidInput = { ...validOrderInput, customerName: '' };

      expect(() => orderService.validateCreateOrderInput(invalidInput)).toThrow(ZodError);
    });

    it('should reject invalid phone number format', () => {
      const invalidInput = { ...validOrderInput, customerPhone: 'invalid-phone' };

      expect(() => orderService.validateCreateOrderInput(invalidInput)).toThrow(ZodError);
    });

    it('should accept valid phone number with + prefix', () => {
      const input = { ...validOrderInput, customerPhone: '+84912345678' };
      const result = orderService.validateCreateOrderInput(input);

      expect(result.customerPhone).toBe('+84912345678');
    });

    it('should accept valid phone number without + prefix', () => {
      const input = { ...validOrderInput, customerPhone: '0912345678' };
      const result = orderService.validateCreateOrderInput(input);

      expect(result.customerPhone).toBe('0912345678');
    });

    it('should reject empty delivery address', () => {
      const invalidInput = { ...validOrderInput, deliveryAddress: '' };

      expect(() => orderService.validateCreateOrderInput(invalidInput)).toThrow(ZodError);
    });

    it('should reject non-positive total price', () => {
      const invalidInput = { ...validOrderInput, totalPrice: 0 };

      expect(() => orderService.validateCreateOrderInput(invalidInput)).toThrow(ZodError);
    });

    it('should reject negative total price', () => {
      const invalidInput = { ...validOrderInput, totalPrice: -10 };

      expect(() => orderService.validateCreateOrderInput(invalidInput)).toThrow(ZodError);
    });

    it('should reject empty items array', () => {
      const invalidInput = { ...validOrderInput, items: [] };

      expect(() => orderService.validateCreateOrderInput(invalidInput)).toThrow(ZodError);
    });

    it('should reject invalid dish ID format', () => {
      const invalidInput = {
        ...validOrderInput,
        items: [{ ...validOrderInput.items[0], dishId: 'not-a-uuid' }],
      };

      expect(() => orderService.validateCreateOrderInput(invalidInput)).toThrow(ZodError);
    });

    it('should reject non-positive quantity', () => {
      const invalidInput = {
        ...validOrderInput,
        items: [{ ...validOrderInput.items[0], quantity: 0 }],
      };

      expect(() => orderService.validateCreateOrderInput(invalidInput)).toThrow(ZodError);
    });

    it('should reject negative item price', () => {
      const invalidInput = {
        ...validOrderInput,
        items: [{ ...validOrderInput.items[0], price: -5 }],
      };

      expect(() => orderService.validateCreateOrderInput(invalidInput)).toThrow(ZodError);
    });

    it('should default paymentMethod to COD when not provided', () => {
      const inputWithoutPayment = { ...validOrderInput };
      delete (inputWithoutPayment as Partial<CreateOrderInput>).paymentMethod;

      const result = orderService.validateCreateOrderInput(inputWithoutPayment);

      expect(result.paymentMethod).toBe('COD');
    });

    it('should accept optional userId', () => {
      const inputWithUserId = {
        ...validOrderInput,
        userId: '880e8400-e29b-41d4-a716-446655440000',
      };

      const result = orderService.validateCreateOrderInput(inputWithUserId);

      expect(result.userId).toBe('880e8400-e29b-41d4-a716-446655440000');
    });

    it('should reject invalid userId format', () => {
      const invalidInput = { ...validOrderInput, userId: 'invalid-uuid' };

      expect(() => orderService.validateCreateOrderInput(invalidInput)).toThrow(ZodError);
    });
  });

  describe('getOrderById', () => {
    const mockOrderWithItems = {
      id: '660e8400-e29b-41d4-a716-446655440000',
      customerName: 'John Doe',
      customerPhone: '+1234567890',
      deliveryAddress: '123 Main St, City',
      totalPrice: 25.98,
      status: 'PENDING',
      paymentMethod: 'COD',
      userId: null,
      createdAt: new Date('2025-01-01'),
      updatedAt: new Date('2025-01-01'),
      items: [
        {
          id: '770e8400-e29b-41d4-a716-446655440000',
          orderId: '660e8400-e29b-41d4-a716-446655440000',
          dishId: '550e8400-e29b-41d4-a716-446655440000',
          quantity: 2,
          price: 12.99,
          note: 'Extra spicy',
          dish: {
            id: '550e8400-e29b-41d4-a716-446655440000',
            name: 'Pho Bo',
            image: '/images/pho-bo.jpg',
          },
        },
      ],
    };

    it('should return order with items and dish details', async () => {
      (mockPrisma.order.findUnique as Mock).mockResolvedValue(mockOrderWithItems);

      const result = await orderService.getOrderById('660e8400-e29b-41d4-a716-446655440000');

      expect(result).toEqual(mockOrderWithItems);
      expect(mockPrisma.order.findUnique).toHaveBeenCalledWith({
        where: { id: '660e8400-e29b-41d4-a716-446655440000' },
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
    });

    it('should return null when order not found', async () => {
      (mockPrisma.order.findUnique as Mock).mockResolvedValue(null);

      // Use valid UUID format that doesn't exist in database
      const result = await orderService.getOrderById('00000000-0000-0000-0000-000000000000');

      expect(result).toBeNull();
    });

    it('should propagate database errors', async () => {
      const dbError = new Error('Database connection failed');
      (mockPrisma.order.findUnique as Mock).mockRejectedValue(dbError);

      await expect(orderService.getOrderById('660e8400-e29b-41d4-a716-446655440000')).rejects.toThrow(
        'Database connection failed'
      );
    });

    it('should throw ZodError for invalid UUID format', async () => {
      await expect(orderService.getOrderById('invalid-id')).rejects.toThrow(ZodError);
      expect(mockPrisma.order.findUnique).not.toHaveBeenCalled();
    });

    it('should throw ZodError for empty string', async () => {
      await expect(orderService.getOrderById('')).rejects.toThrow(ZodError);
      expect(mockPrisma.order.findUnique).not.toHaveBeenCalled();
    });
  });

  describe('createOrder', () => {
    it('should create order with items using transaction', async () => {
      // Mock the transaction to execute the callback with a mock tx
      (mockPrisma.$transaction as Mock).mockImplementation(async (callback) => {
        const mockTx = {
          order: {
            create: vi.fn().mockResolvedValue(mockCreatedOrder),
          },
          orderItem: {
            create: vi.fn().mockResolvedValue(mockCreatedOrderItem),
          },
        };
        return callback(mockTx);
      });

      const result = await orderService.createOrder(validOrderInput);

      expect(result).toEqual({
        ...mockCreatedOrder,
        items: [mockCreatedOrderItem],
      });
      expect(mockPrisma.$transaction).toHaveBeenCalledTimes(1);
    });

    it('should create order with multiple items', async () => {
      const multiItemInput: CreateOrderInput = {
        ...validOrderInput,
        items: [
          {
            dishId: '550e8400-e29b-41d4-a716-446655440000',
            quantity: 2,
            price: 12.99,
          },
          {
            dishId: '550e8400-e29b-41d4-a716-446655440001',
            quantity: 1,
            price: 8.99,
            note: 'No onions',
          },
        ],
      };

      const mockOrderItem2 = {
        id: '770e8400-e29b-41d4-a716-446655440001',
        orderId: '660e8400-e29b-41d4-a716-446655440000',
        dishId: '550e8400-e29b-41d4-a716-446655440001',
        quantity: 1,
        price: 8.99,
        note: 'No onions',
      };

      (mockPrisma.$transaction as Mock).mockImplementation(async (callback) => {
        const mockTx = {
          order: {
            create: vi.fn().mockResolvedValue(mockCreatedOrder),
          },
          orderItem: {
            create: vi
              .fn()
              .mockResolvedValueOnce(mockCreatedOrderItem)
              .mockResolvedValueOnce(mockOrderItem2),
          },
        };
        return callback(mockTx);
      });

      const result = await orderService.createOrder(multiItemInput);

      expect(result.items).toHaveLength(2);
    });

    it('should pass correct data to order.create', async () => {
      let capturedOrderData: unknown;

      (mockPrisma.$transaction as Mock).mockImplementation(async (callback) => {
        const mockTx = {
          order: {
            create: vi.fn().mockImplementation((args) => {
              capturedOrderData = args.data;
              return Promise.resolve(mockCreatedOrder);
            }),
          },
          orderItem: {
            create: vi.fn().mockResolvedValue(mockCreatedOrderItem),
          },
        };
        return callback(mockTx);
      });

      await orderService.createOrder(validOrderInput);

      expect(capturedOrderData).toEqual({
        customerName: 'John Doe',
        customerPhone: '+1234567890',
        deliveryAddress: '123 Main St, City',
        totalPrice: 25.98,
        paymentMethod: 'COD',
        userId: undefined,
      });
    });

    it('should pass correct data to orderItem.create with price snapshot', async () => {
      const capturedItemData: unknown[] = [];

      (mockPrisma.$transaction as Mock).mockImplementation(async (callback) => {
        const mockTx = {
          order: {
            create: vi.fn().mockResolvedValue(mockCreatedOrder),
          },
          orderItem: {
            create: vi.fn().mockImplementation((args) => {
              capturedItemData.push(args.data);
              return Promise.resolve(mockCreatedOrderItem);
            }),
          },
        };
        return callback(mockTx);
      });

      await orderService.createOrder(validOrderInput);

      expect(capturedItemData[0]).toEqual({
        orderId: mockCreatedOrder.id,
        dishId: '550e8400-e29b-41d4-a716-446655440000',
        quantity: 2,
        price: 12.99, // Price snapshot at order time
        note: 'Extra spicy',
      });
    });

    it('should throw ZodError for invalid input', async () => {
      const invalidInput = { ...validOrderInput, customerName: '' };

      await expect(orderService.createOrder(invalidInput)).rejects.toThrow(ZodError);
      expect(mockPrisma.$transaction).not.toHaveBeenCalled();
    });

    it('should propagate transaction errors', async () => {
      const dbError = new Error('Database connection failed');
      (mockPrisma.$transaction as Mock).mockRejectedValue(dbError);

      await expect(orderService.createOrder(validOrderInput)).rejects.toThrow(
        'Database connection failed'
      );
    });

    it('should create order with userId when provided', async () => {
      const inputWithUser: CreateOrderInput = {
        ...validOrderInput,
        userId: '880e8400-e29b-41d4-a716-446655440000',
      };

      let capturedOrderData: { userId?: string };

      (mockPrisma.$transaction as Mock).mockImplementation(async (callback) => {
        const mockTx = {
          order: {
            create: vi.fn().mockImplementation((args) => {
              capturedOrderData = args.data;
              return Promise.resolve({ ...mockCreatedOrder, userId: inputWithUser.userId });
            }),
          },
          orderItem: {
            create: vi.fn().mockResolvedValue(mockCreatedOrderItem),
          },
        };
        return callback(mockTx);
      });

      const result = await orderService.createOrder(inputWithUser);

      expect(capturedOrderData!.userId).toBe('880e8400-e29b-41d4-a716-446655440000');
      expect(result.userId).toBe('880e8400-e29b-41d4-a716-446655440000');
    });
  });

  describe('getActiveOrders', () => {
    const mockActiveOrders = [
      {
        id: '660e8400-e29b-41d4-a716-446655440000',
        customerName: 'John Doe',
        customerPhone: '+1234567890',
        deliveryAddress: '123 Main St',
        totalPrice: 25.98,
        status: 'PENDING',
        paymentMethod: 'COD',
        userId: null,
        createdAt: new Date('2025-01-01T10:00:00'),
        updatedAt: new Date('2025-01-01T10:00:00'),
        items: [
          {
            id: 'item-1',
            orderId: '660e8400-e29b-41d4-a716-446655440000',
            dishId: 'dish-1',
            quantity: 2,
            price: 12.99,
            note: null,
            dish: { id: 'dish-1', name: 'Pho Bo', image: '/images/pho.jpg' },
          },
        ],
      },
      {
        id: '660e8400-e29b-41d4-a716-446655440001',
        customerName: 'Jane Smith',
        customerPhone: '+0987654321',
        deliveryAddress: '456 Oak Ave',
        totalPrice: 18.50,
        status: 'ACCEPTED',
        paymentMethod: 'COD',
        userId: 'user-123',
        createdAt: new Date('2025-01-01T09:30:00'),
        updatedAt: new Date('2025-01-01T09:35:00'),
        items: [
          {
            id: 'item-2',
            orderId: '660e8400-e29b-41d4-a716-446655440001',
            dishId: 'dish-2',
            quantity: 1,
            price: 18.50,
            note: 'Extra spicy',
            dish: { id: 'dish-2', name: 'Bun Cha', image: '/images/buncha.jpg' },
          },
        ],
      },
    ];

    it('should return active orders excluding COMPLETED and CANCELLED', async () => {
      (mockPrisma.order.findMany as Mock).mockResolvedValue(mockActiveOrders);

      const result = await orderService.getActiveOrders();

      expect(result).toEqual(mockActiveOrders);
      expect(mockPrisma.order.findMany).toHaveBeenCalledWith({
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
    });

    it('should return empty array when no active orders exist', async () => {
      (mockPrisma.order.findMany as Mock).mockResolvedValue([]);

      const result = await orderService.getActiveOrders();

      expect(result).toEqual([]);
    });

    it('should propagate database errors', async () => {
      const dbError = new Error('Database connection failed');
      (mockPrisma.order.findMany as Mock).mockRejectedValue(dbError);

      await expect(orderService.getActiveOrders()).rejects.toThrow('Database connection failed');
    });
  });

  describe('updateOrderStatus', () => {
    const mockUpdatedOrder = {
      id: '660e8400-e29b-41d4-a716-446655440000',
      customerName: 'John Doe',
      customerPhone: '+1234567890',
      deliveryAddress: '123 Main St, City',
      totalPrice: 25.98,
      status: 'ACCEPTED',
      paymentMethod: 'COD',
      userId: null,
      createdAt: new Date('2025-01-01'),
      updatedAt: new Date('2025-01-01'),
      items: [
        {
          id: 'item-1',
          orderId: '660e8400-e29b-41d4-a716-446655440000',
          dishId: 'dish-1',
          quantity: 2,
          price: 12.99,
          note: null,
          dish: { id: 'dish-1', name: 'Pho Bo', image: '/images/pho.jpg' },
        },
      ],
    };

    it('should update order status to ACCEPTED', async () => {
      (mockPrisma.order.update as Mock).mockResolvedValue(mockUpdatedOrder);

      const result = await orderService.updateOrderStatus(
        '660e8400-e29b-41d4-a716-446655440000',
        'ACCEPTED'
      );

      expect(result).toEqual(mockUpdatedOrder);
      expect(mockPrisma.order.update).toHaveBeenCalledWith({
        where: { id: '660e8400-e29b-41d4-a716-446655440000' },
        data: { status: 'ACCEPTED' },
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
    });

    it('should update order status to COMPLETED', async () => {
      const completedOrder = { ...mockUpdatedOrder, status: 'COMPLETED' };
      (mockPrisma.order.update as Mock).mockResolvedValue(completedOrder);

      const result = await orderService.updateOrderStatus(
        '660e8400-e29b-41d4-a716-446655440000',
        'COMPLETED'
      );

      expect(result.status).toBe('COMPLETED');
    });

    it('should update order status to CANCELLED', async () => {
      const cancelledOrder = { ...mockUpdatedOrder, status: 'CANCELLED' };
      (mockPrisma.order.update as Mock).mockResolvedValue(cancelledOrder);

      const result = await orderService.updateOrderStatus(
        '660e8400-e29b-41d4-a716-446655440000',
        'CANCELLED'
      );

      expect(result.status).toBe('CANCELLED');
    });

    it('should throw ZodError for invalid status', async () => {
      await expect(
        orderService.updateOrderStatus('660e8400-e29b-41d4-a716-446655440000', 'INVALID_STATUS')
      ).rejects.toThrow(ZodError);
      expect(mockPrisma.order.update).not.toHaveBeenCalled();
    });

    it('should throw ZodError for invalid order ID format', async () => {
      await expect(orderService.updateOrderStatus('invalid-id', 'ACCEPTED')).rejects.toThrow(
        ZodError
      );
      expect(mockPrisma.order.update).not.toHaveBeenCalled();
    });

    it('should propagate database errors', async () => {
      const dbError = new Error('Database connection failed');
      (mockPrisma.order.update as Mock).mockRejectedValue(dbError);

      await expect(
        orderService.updateOrderStatus('660e8400-e29b-41d4-a716-446655440000', 'ACCEPTED')
      ).rejects.toThrow('Database connection failed');
    });

    it('should throw error when order not found', async () => {
      const notFoundError = new Error('Record not found');
      (notFoundError as Error & { code?: string }).code = 'P2025';
      (mockPrisma.order.update as Mock).mockRejectedValue(notFoundError);

      await expect(
        orderService.updateOrderStatus('660e8400-e29b-41d4-a716-446655440000', 'ACCEPTED')
      ).rejects.toThrow('Record not found');
    });
  });

  describe('getOrderSummary', () => {
    it('should return count and total revenue for completed orders on given date', async () => {
      const mockAggregateResult = {
        _count: { id: 5 },
        _sum: { totalPrice: 125.50 },
      };
      (mockPrisma.order.aggregate as Mock).mockResolvedValue(mockAggregateResult);

      const result = await orderService.getOrderSummary('2025-12-24');

      expect(result).toEqual({
        orderCount: 5,
        totalRevenue: 125.50,
      });
      expect(mockPrisma.order.aggregate).toHaveBeenCalledWith({
        where: {
          status: 'COMPLETED',
          createdAt: {
            gte: expect.any(Date),
            lt: expect.any(Date),
          },
        },
        _count: { id: true },
        _sum: { totalPrice: true },
      });
    });

    it('should return zero values when no completed orders exist', async () => {
      const mockAggregateResult = {
        _count: { id: 0 },
        _sum: { totalPrice: null },
      };
      (mockPrisma.order.aggregate as Mock).mockResolvedValue(mockAggregateResult);

      const result = await orderService.getOrderSummary('2025-12-24');

      expect(result).toEqual({
        orderCount: 0,
        totalRevenue: 0,
      });
    });

    it('should use today date when no date provided', async () => {
      const mockAggregateResult = {
        _count: { id: 3 },
        _sum: { totalPrice: 75.00 },
      };
      (mockPrisma.order.aggregate as Mock).mockResolvedValue(mockAggregateResult);

      await orderService.getOrderSummary();

      expect(mockPrisma.order.aggregate).toHaveBeenCalled();
    });

    it('should propagate database errors', async () => {
      const dbError = new Error('Database connection failed');
      (mockPrisma.order.aggregate as Mock).mockRejectedValue(dbError);

      await expect(orderService.getOrderSummary('2025-12-24')).rejects.toThrow(
        'Database connection failed'
      );
    });
  });

  describe('getOrderHistory', () => {
    const mockHistoryOrders = [
      {
        id: '660e8400-e29b-41d4-a716-446655440000',
        customerName: 'John Doe',
        customerPhone: '+1234567890',
        deliveryAddress: '123 Main St',
        totalPrice: 25.98,
        status: 'COMPLETED',
        paymentMethod: 'COD',
        userId: null,
        createdAt: new Date('2025-01-01T10:00:00'),
        updatedAt: new Date('2025-01-01T10:30:00'),
        items: [
          {
            id: 'item-1',
            orderId: '660e8400-e29b-41d4-a716-446655440000',
            dishId: 'dish-1',
            quantity: 2,
            price: 12.99,
            note: null,
            dish: { id: 'dish-1', name: 'Pho Bo', image: '/images/pho.jpg' },
          },
        ],
      },
      {
        id: '660e8400-e29b-41d4-a716-446655440001',
        customerName: 'Jane Smith',
        customerPhone: '+0987654321',
        deliveryAddress: '456 Oak Ave',
        totalPrice: 18.50,
        status: 'CANCELLED',
        paymentMethod: 'COD',
        userId: 'user-123',
        createdAt: new Date('2025-01-01T09:00:00'),
        updatedAt: new Date('2025-01-01T09:15:00'),
        items: [],
      },
    ];

    it('should return paginated history orders (COMPLETED and CANCELLED only)', async () => {
      (mockPrisma.order.findMany as Mock).mockResolvedValue(mockHistoryOrders);
      (mockPrisma.order.count as Mock).mockResolvedValue(2);

      const result = await orderService.getOrderHistory({ page: 1, limit: 20 });

      expect(result).toEqual({
        orders: mockHistoryOrders,
        pagination: {
          page: 1,
          limit: 20,
          total: 2,
          totalPages: 1,
        },
      });
      expect(mockPrisma.order.findMany).toHaveBeenCalledWith({
        where: {
          status: {
            in: ['COMPLETED', 'CANCELLED'],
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
        skip: 0,
        take: 20,
      });
    });

    it('should return empty array when no history orders exist', async () => {
      (mockPrisma.order.findMany as Mock).mockResolvedValue([]);
      (mockPrisma.order.count as Mock).mockResolvedValue(0);

      const result = await orderService.getOrderHistory({ page: 1, limit: 20 });

      expect(result).toEqual({
        orders: [],
        pagination: {
          page: 1,
          limit: 20,
          total: 0,
          totalPages: 0,
        },
      });
    });

    it('should calculate correct skip offset for pagination', async () => {
      (mockPrisma.order.findMany as Mock).mockResolvedValue([]);
      (mockPrisma.order.count as Mock).mockResolvedValue(100);

      await orderService.getOrderHistory({ page: 3, limit: 20 });

      expect(mockPrisma.order.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          skip: 40, // (3 - 1) * 20
          take: 20,
        })
      );
    });

    it('should use default pagination values when not provided', async () => {
      (mockPrisma.order.findMany as Mock).mockResolvedValue([]);
      (mockPrisma.order.count as Mock).mockResolvedValue(0);

      await orderService.getOrderHistory();

      expect(mockPrisma.order.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          skip: 0,
          take: 20,
        })
      );
    });

    it('should propagate database errors', async () => {
      const dbError = new Error('Database connection failed');
      (mockPrisma.order.findMany as Mock).mockRejectedValue(dbError);

      await expect(orderService.getOrderHistory({ page: 1, limit: 20 })).rejects.toThrow(
        'Database connection failed'
      );
    });
  });

  describe('getCustomerOrders', () => {
    const mockCustomerOrders = [
      {
        id: '660e8400-e29b-41d4-a716-446655440000',
        customerName: 'John Doe',
        customerPhone: '+1234567890',
        deliveryAddress: '123 Main St',
        totalPrice: 25.98,
        status: 'COMPLETED',
        paymentMethod: 'COD',
        userId: 'user-123',
        createdAt: new Date('2025-01-02T10:00:00'),
        updatedAt: new Date('2025-01-02T10:30:00'),
        _count: { items: 3 },
      },
      {
        id: '660e8400-e29b-41d4-a716-446655440001',
        customerName: 'John Doe',
        customerPhone: '+1234567890',
        deliveryAddress: '123 Main St',
        totalPrice: 18.50,
        status: 'PENDING',
        paymentMethod: 'COD',
        userId: 'user-123',
        createdAt: new Date('2025-01-01T09:00:00'),
        updatedAt: new Date('2025-01-01T09:15:00'),
        _count: { items: 1 },
      },
    ];

    it('should return paginated customer orders with itemCount', async () => {
      (mockPrisma.order.findMany as Mock).mockResolvedValue(mockCustomerOrders);
      (mockPrisma.order.count as Mock).mockResolvedValue(2);

      const result = await orderService.getCustomerOrders('user-123', { page: 1, limit: 20 });

      expect(result).toEqual({
        orders: [
          {
            id: '660e8400-e29b-41d4-a716-446655440000',
            createdAt: new Date('2025-01-02T10:00:00'),
            totalPrice: 25.98,
            status: 'COMPLETED',
            itemCount: 3,
          },
          {
            id: '660e8400-e29b-41d4-a716-446655440001',
            createdAt: new Date('2025-01-01T09:00:00'),
            totalPrice: 18.50,
            status: 'PENDING',
            itemCount: 1,
          },
        ],
        pagination: {
          page: 1,
          limit: 20,
          total: 2,
          totalPages: 1,
        },
      });
    });

    it('should filter orders by userId', async () => {
      (mockPrisma.order.findMany as Mock).mockResolvedValue(mockCustomerOrders);
      (mockPrisma.order.count as Mock).mockResolvedValue(2);

      await orderService.getCustomerOrders('user-123', { page: 1, limit: 20 });

      expect(mockPrisma.order.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { userId: 'user-123' },
        })
      );
      expect(mockPrisma.order.count).toHaveBeenCalledWith({
        where: { userId: 'user-123' },
      });
    });

    it('should include _count for items', async () => {
      (mockPrisma.order.findMany as Mock).mockResolvedValue(mockCustomerOrders);
      (mockPrisma.order.count as Mock).mockResolvedValue(2);

      await orderService.getCustomerOrders('user-123', { page: 1, limit: 20 });

      expect(mockPrisma.order.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          include: { _count: { select: { items: true } } },
        })
      );
    });

    it('should sort by createdAt descending (newest first)', async () => {
      (mockPrisma.order.findMany as Mock).mockResolvedValue(mockCustomerOrders);
      (mockPrisma.order.count as Mock).mockResolvedValue(2);

      await orderService.getCustomerOrders('user-123', { page: 1, limit: 20 });

      expect(mockPrisma.order.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          orderBy: { createdAt: 'desc' },
        })
      );
    });

    it('should return empty array when customer has no orders', async () => {
      (mockPrisma.order.findMany as Mock).mockResolvedValue([]);
      (mockPrisma.order.count as Mock).mockResolvedValue(0);

      const result = await orderService.getCustomerOrders('user-no-orders', { page: 1, limit: 20 });

      expect(result).toEqual({
        orders: [],
        pagination: {
          page: 1,
          limit: 20,
          total: 0,
          totalPages: 0,
        },
      });
    });

    it('should calculate correct skip offset for pagination', async () => {
      (mockPrisma.order.findMany as Mock).mockResolvedValue([]);
      (mockPrisma.order.count as Mock).mockResolvedValue(100);

      await orderService.getCustomerOrders('user-123', { page: 3, limit: 20 });

      expect(mockPrisma.order.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          skip: 40, // (3 - 1) * 20
          take: 20,
        })
      );
    });

    it('should use default pagination values when not provided', async () => {
      (mockPrisma.order.findMany as Mock).mockResolvedValue([]);
      (mockPrisma.order.count as Mock).mockResolvedValue(0);

      await orderService.getCustomerOrders('user-123');

      expect(mockPrisma.order.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          skip: 0,
          take: 20,
        })
      );
    });

    it('should propagate database errors', async () => {
      const dbError = new Error('Database connection failed');
      (mockPrisma.order.findMany as Mock).mockRejectedValue(dbError);

      await expect(orderService.getCustomerOrders('user-123', { page: 1, limit: 20 })).rejects.toThrow(
        'Database connection failed'
      );
    });
  });
});
