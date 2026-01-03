import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { Request, Response } from 'express';
import { ZodError } from 'zod';
import { OrdersController } from '../orders.controller';
import { orderService } from '../orders.service';

vi.mock('../orders.service', () => ({
  orderService: {
    createOrder: vi.fn(),
    getOrderById: vi.fn(),
    getActiveOrders: vi.fn(),
    updateOrderStatus: vi.fn(),
    getOrderSummary: vi.fn(),
    getOrderHistory: vi.fn(),
    getCustomerOrders: vi.fn(),
  },
}));

const mockedOrderService = vi.mocked(orderService);

describe('OrdersController', () => {
  let controller: OrdersController;
  let mockReq: Partial<Request>;
  let mockRes: Partial<Response>;

  beforeEach(() => {
    controller = new OrdersController();
    mockReq = {
      body: {},
      params: {},
    };
    mockRes = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn(),
    };
    vi.clearAllMocks();
  });

  describe('getOrderById', () => {
    const mockOrder = {
      id: '660e8400-e29b-41d4-a716-446655440000',
      customerName: 'John Doe',
      customerPhone: '+1234567890',
      deliveryAddress: '123 Main St',
      totalPrice: 25.99,
      status: 'PENDING',
      paymentMethod: 'COD',
      userId: null,
      createdAt: new Date(),
      updatedAt: new Date(),
      items: [
        {
          id: 'item-uuid-1',
          orderId: '660e8400-e29b-41d4-a716-446655440000',
          dishId: '550e8400-e29b-41d4-a716-446655440000',
          quantity: 2,
          price: 12.99,
          note: null,
          dish: {
            id: '550e8400-e29b-41d4-a716-446655440000',
            name: 'Pho Bo',
            image: '/images/pho-bo.jpg',
          },
        },
      ],
    };

    it('returns 200 with order data when order exists (unauthenticated guest)', async () => {
      mockReq.params = { id: '660e8400-e29b-41d4-a716-446655440000' };
      mockReq.userId = undefined;
      mockedOrderService.getOrderById.mockResolvedValueOnce(mockOrder);

      await controller.getOrderById(mockReq as Request, mockRes as Response);

      expect(mockedOrderService.getOrderById).toHaveBeenCalledWith('660e8400-e29b-41d4-a716-446655440000');
      expect(mockRes.status).toHaveBeenCalledWith(200);
      expect(mockRes.json).toHaveBeenCalledWith({
        success: true,
        data: mockOrder,
      });
    });

    it('returns 200 when CUSTOMER accesses their own order', async () => {
      const customerOrder = { ...mockOrder, userId: 'customer-123' };
      mockReq.params = { id: '660e8400-e29b-41d4-a716-446655440000' };
      mockReq.userId = 'customer-123';
      mockReq.userRole = 'CUSTOMER';
      mockedOrderService.getOrderById.mockResolvedValueOnce(customerOrder);

      await controller.getOrderById(mockReq as Request, mockRes as Response);

      expect(mockRes.status).toHaveBeenCalledWith(200);
      expect(mockRes.json).toHaveBeenCalledWith({
        success: true,
        data: customerOrder,
      });
    });

    it('returns 403 when CUSTOMER tries to access another users order', async () => {
      const otherUserOrder = { ...mockOrder, userId: 'other-user-456' };
      mockReq.params = { id: '660e8400-e29b-41d4-a716-446655440000' };
      mockReq.userId = 'customer-123';
      mockReq.userRole = 'CUSTOMER';
      mockedOrderService.getOrderById.mockResolvedValueOnce(otherUserOrder);

      await controller.getOrderById(mockReq as Request, mockRes as Response);

      expect(mockRes.status).toHaveBeenCalledWith(403);
      expect(mockRes.json).toHaveBeenCalledWith({
        success: false,
        error: 'Forbidden',
        message: 'You do not have permission to view this order',
      });
    });

    it('returns 200 when ADMIN accesses any order', async () => {
      const otherUserOrder = { ...mockOrder, userId: 'other-user-456' };
      mockReq.params = { id: '660e8400-e29b-41d4-a716-446655440000' };
      mockReq.userId = 'admin-123';
      mockReq.userRole = 'ADMIN';
      mockedOrderService.getOrderById.mockResolvedValueOnce(otherUserOrder);

      await controller.getOrderById(mockReq as Request, mockRes as Response);

      expect(mockRes.status).toHaveBeenCalledWith(200);
      expect(mockRes.json).toHaveBeenCalledWith({
        success: true,
        data: otherUserOrder,
      });
    });

    it('returns 200 when CUSTOMER accesses guest order (null userId)', async () => {
      mockReq.params = { id: '660e8400-e29b-41d4-a716-446655440000' };
      mockReq.userId = 'customer-123';
      mockReq.userRole = 'CUSTOMER';
      mockedOrderService.getOrderById.mockResolvedValueOnce(mockOrder); // userId is null

      await controller.getOrderById(mockReq as Request, mockRes as Response);

      // Guest orders (userId: null) should be accessible by any authenticated user
      expect(mockRes.status).toHaveBeenCalledWith(200);
    });

    it('returns 404 when order not found', async () => {
      mockReq.params = { id: 'non-existent-id' };
      mockedOrderService.getOrderById.mockResolvedValueOnce(null);

      await controller.getOrderById(mockReq as Request, mockRes as Response);

      expect(mockRes.status).toHaveBeenCalledWith(404);
      expect(mockRes.json).toHaveBeenCalledWith({
        success: false,
        error: 'NotFoundError',
        message: 'Order not found',
      });
    });

    it('returns 500 for internal server errors', async () => {
      mockReq.params = { id: '660e8400-e29b-41d4-a716-446655440000' };
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      mockedOrderService.getOrderById.mockRejectedValueOnce(new Error('Database error'));

      await controller.getOrderById(mockReq as Request, mockRes as Response);

      expect(mockRes.status).toHaveBeenCalledWith(500);
      expect(mockRes.json).toHaveBeenCalledWith({
        success: false,
        error: 'InternalServerError',
        message: 'Failed to fetch order',
      });
      expect(consoleSpy).toHaveBeenCalled();
      consoleSpy.mockRestore();
    });

    it('returns 400 for invalid UUID format', async () => {
      const zodError = new ZodError([
        {
          code: 'invalid_string',
          validation: 'uuid',
          message: 'Invalid order ID format',
          path: [],
        },
      ]);
      mockReq.params = { id: 'invalid-id' };
      mockedOrderService.getOrderById.mockRejectedValueOnce(zodError);

      await controller.getOrderById(mockReq as Request, mockRes as Response);

      expect(mockRes.status).toHaveBeenCalledWith(400);
      expect(mockRes.json).toHaveBeenCalledWith({
        success: false,
        error: 'ValidationError',
        message: 'Invalid order ID format',
        details: zodError.errors,
      });
    });
  });

  describe('createOrder', () => {
    const validOrderData = {
      customerName: 'John Doe',
      customerPhone: '+1234567890',
      deliveryAddress: '123 Main St',
      totalPrice: 25.99,
      items: [
        {
          dishId: '550e8400-e29b-41d4-a716-446655440000',
          quantity: 2,
          price: 12.99,
        },
      ],
    };

    const mockCreatedOrder = {
      id: 'order-uuid-1',
      ...validOrderData,
      status: 'PENDING',
      paymentMethod: 'COD',
      userId: null,
      createdAt: new Date(),
      updatedAt: new Date(),
      items: [
        {
          id: 'item-uuid-1',
          orderId: 'order-uuid-1',
          dishId: validOrderData.items[0].dishId,
          quantity: 2,
          price: 12.99,
          note: null,
        },
      ],
    };

    it('creates order successfully and returns 201', async () => {
      mockReq.body = validOrderData;
      mockedOrderService.createOrder.mockResolvedValueOnce(mockCreatedOrder);

      await controller.createOrder(mockReq as Request, mockRes as Response);

      expect(mockedOrderService.createOrder).toHaveBeenCalledWith(validOrderData);
      expect(mockRes.status).toHaveBeenCalledWith(201);
      expect(mockRes.json).toHaveBeenCalledWith({
        success: true,
        data: mockCreatedOrder,
        message: 'Order created successfully',
      });
    });

    it('returns 400 for validation errors', async () => {
      const zodError = new ZodError([
        {
          code: 'too_small',
          minimum: 1,
          type: 'string',
          inclusive: true,
          exact: false,
          message: 'Customer name is required',
          path: ['customerName'],
        },
      ]);
      mockReq.body = { customerName: '' };
      mockedOrderService.createOrder.mockRejectedValueOnce(zodError);

      await controller.createOrder(mockReq as Request, mockRes as Response);

      expect(mockRes.status).toHaveBeenCalledWith(400);
      expect(mockRes.json).toHaveBeenCalledWith({
        success: false,
        error: 'ValidationError',
        message: 'Customer name is required',
        details: zodError.errors,
      });
    });

    it('returns 500 for internal server errors', async () => {
      mockReq.body = validOrderData;
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      mockedOrderService.createOrder.mockRejectedValueOnce(new Error('Database connection failed'));

      await controller.createOrder(mockReq as Request, mockRes as Response);

      expect(mockRes.status).toHaveBeenCalledWith(500);
      expect(mockRes.json).toHaveBeenCalledWith({
        success: false,
        error: 'InternalServerError',
        message: 'Failed to create order',
      });
      expect(consoleSpy).toHaveBeenCalled();
      consoleSpy.mockRestore();
    });

    it('joins multiple validation error messages', async () => {
      const zodError = new ZodError([
        {
          code: 'too_small',
          minimum: 1,
          type: 'string',
          inclusive: true,
          exact: false,
          message: 'Customer name is required',
          path: ['customerName'],
        },
        {
          code: 'invalid_string',
          validation: 'regex',
          message: 'Invalid phone number format',
          path: ['customerPhone'],
        },
      ]);
      mockReq.body = {};
      mockedOrderService.createOrder.mockRejectedValueOnce(zodError);

      await controller.createOrder(mockReq as Request, mockRes as Response);

      expect(mockRes.status).toHaveBeenCalledWith(400);
      expect(mockRes.json).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'Customer name is required, Invalid phone number format',
        })
      );
    });
  });

  describe('getActiveOrders', () => {
    const mockActiveOrders = [
      {
        id: '660e8400-e29b-41d4-a716-446655440000',
        customerName: 'John Doe',
        customerPhone: '+1234567890',
        deliveryAddress: '123 Main St',
        totalPrice: 25.99,
        status: 'PENDING',
        paymentMethod: 'COD',
        userId: null,
        createdAt: new Date(),
        updatedAt: new Date(),
        items: [],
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
        createdAt: new Date(),
        updatedAt: new Date(),
        items: [],
      },
    ];

    it('returns 200 with active orders list', async () => {
      mockedOrderService.getActiveOrders.mockResolvedValueOnce(mockActiveOrders);

      await controller.getActiveOrders(mockReq as Request, mockRes as Response);

      expect(mockedOrderService.getActiveOrders).toHaveBeenCalled();
      expect(mockRes.status).toHaveBeenCalledWith(200);
      expect(mockRes.json).toHaveBeenCalledWith({
        success: true,
        data: mockActiveOrders,
      });
    });

    it('returns 200 with empty array when no active orders', async () => {
      mockedOrderService.getActiveOrders.mockResolvedValueOnce([]);

      await controller.getActiveOrders(mockReq as Request, mockRes as Response);

      expect(mockRes.status).toHaveBeenCalledWith(200);
      expect(mockRes.json).toHaveBeenCalledWith({
        success: true,
        data: [],
      });
    });

    it('returns 500 for internal server errors', async () => {
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      mockedOrderService.getActiveOrders.mockRejectedValueOnce(new Error('Database error'));

      await controller.getActiveOrders(mockReq as Request, mockRes as Response);

      expect(mockRes.status).toHaveBeenCalledWith(500);
      expect(mockRes.json).toHaveBeenCalledWith({
        success: false,
        error: 'InternalServerError',
        message: 'Failed to fetch active orders',
      });
      expect(consoleSpy).toHaveBeenCalled();
      consoleSpy.mockRestore();
    });
  });

  describe('updateOrderStatus', () => {
    const mockUpdatedOrder = {
      id: '660e8400-e29b-41d4-a716-446655440000',
      customerName: 'John Doe',
      customerPhone: '+1234567890',
      deliveryAddress: '123 Main St',
      totalPrice: 25.99,
      status: 'ACCEPTED',
      paymentMethod: 'COD',
      userId: null,
      createdAt: new Date(),
      updatedAt: new Date(),
      items: [
        {
          id: 'item-uuid-1',
          orderId: '660e8400-e29b-41d4-a716-446655440000',
          dishId: '550e8400-e29b-41d4-a716-446655440000',
          quantity: 2,
          price: 12.99,
          note: null,
          dish: {
            id: '550e8400-e29b-41d4-a716-446655440000',
            name: 'Pho Bo',
            image: '/images/pho-bo.jpg',
          },
        },
      ],
    };

    it('returns 200 with updated order when status update succeeds', async () => {
      mockReq.params = { id: '660e8400-e29b-41d4-a716-446655440000' };
      mockReq.body = { status: 'ACCEPTED' };
      mockedOrderService.updateOrderStatus.mockResolvedValueOnce(mockUpdatedOrder);

      await controller.updateOrderStatus(mockReq as Request, mockRes as Response);

      expect(mockedOrderService.updateOrderStatus).toHaveBeenCalledWith(
        '660e8400-e29b-41d4-a716-446655440000',
        'ACCEPTED'
      );
      expect(mockRes.status).toHaveBeenCalledWith(200);
      expect(mockRes.json).toHaveBeenCalledWith({
        success: true,
        data: mockUpdatedOrder,
        message: 'Order status updated successfully',
      });
    });

    it('returns 200 when updating to COMPLETED', async () => {
      const completedOrder = { ...mockUpdatedOrder, status: 'COMPLETED' };
      mockReq.params = { id: '660e8400-e29b-41d4-a716-446655440000' };
      mockReq.body = { status: 'COMPLETED' };
      mockedOrderService.updateOrderStatus.mockResolvedValueOnce(completedOrder);

      await controller.updateOrderStatus(mockReq as Request, mockRes as Response);

      expect(mockedOrderService.updateOrderStatus).toHaveBeenCalledWith(
        '660e8400-e29b-41d4-a716-446655440000',
        'COMPLETED'
      );
      expect(mockRes.status).toHaveBeenCalledWith(200);
    });

    it('returns 200 when updating to CANCELLED', async () => {
      const cancelledOrder = { ...mockUpdatedOrder, status: 'CANCELLED' };
      mockReq.params = { id: '660e8400-e29b-41d4-a716-446655440000' };
      mockReq.body = { status: 'CANCELLED' };
      mockedOrderService.updateOrderStatus.mockResolvedValueOnce(cancelledOrder);

      await controller.updateOrderStatus(mockReq as Request, mockRes as Response);

      expect(mockedOrderService.updateOrderStatus).toHaveBeenCalledWith(
        '660e8400-e29b-41d4-a716-446655440000',
        'CANCELLED'
      );
      expect(mockRes.status).toHaveBeenCalledWith(200);
    });

    it('returns 400 for validation errors (invalid status)', async () => {
      const zodError = new ZodError([
        {
          code: 'invalid_enum_value',
          options: ['ACCEPTED', 'COMPLETED', 'CANCELLED'],
          received: 'INVALID',
          message: 'Status must be ACCEPTED, COMPLETED, or CANCELLED',
          path: ['status'],
        },
      ]);
      mockReq.params = { id: '660e8400-e29b-41d4-a716-446655440000' };
      mockReq.body = { status: 'INVALID' };
      mockedOrderService.updateOrderStatus.mockRejectedValueOnce(zodError);

      await controller.updateOrderStatus(mockReq as Request, mockRes as Response);

      expect(mockRes.status).toHaveBeenCalledWith(400);
      expect(mockRes.json).toHaveBeenCalledWith({
        success: false,
        error: 'ValidationError',
        message: 'Status must be ACCEPTED, COMPLETED, or CANCELLED',
        details: zodError.errors,
      });
    });

    it('returns 404 when order not found', async () => {
      const notFoundError = new Error('Record to update not found');
      (notFoundError as Error & { code?: string }).code = 'P2025';
      mockReq.params = { id: '660e8400-e29b-41d4-a716-446655440000' };
      mockReq.body = { status: 'ACCEPTED' };
      mockedOrderService.updateOrderStatus.mockRejectedValueOnce(notFoundError);

      await controller.updateOrderStatus(mockReq as Request, mockRes as Response);

      expect(mockRes.status).toHaveBeenCalledWith(404);
      expect(mockRes.json).toHaveBeenCalledWith({
        success: false,
        error: 'NotFoundError',
        message: 'Order not found',
      });
    });

    it('returns 500 for internal server errors', async () => {
      mockReq.params = { id: '660e8400-e29b-41d4-a716-446655440000' };
      mockReq.body = { status: 'ACCEPTED' };
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      mockedOrderService.updateOrderStatus.mockRejectedValueOnce(new Error('Database error'));

      await controller.updateOrderStatus(mockReq as Request, mockRes as Response);

      expect(mockRes.status).toHaveBeenCalledWith(500);
      expect(mockRes.json).toHaveBeenCalledWith({
        success: false,
        error: 'InternalServerError',
        message: 'Failed to update order status',
      });
      expect(consoleSpy).toHaveBeenCalled();
      consoleSpy.mockRestore();
    });
  });

  describe('getOrderSummary', () => {
    const mockSummary = {
      orderCount: 5,
      totalRevenue: 125.50,
    };

    it('returns 200 with summary data for today when no date provided', async () => {
      mockReq.query = {};
      mockedOrderService.getOrderSummary.mockResolvedValueOnce(mockSummary);

      await controller.getOrderSummary(mockReq as Request, mockRes as Response);

      expect(mockedOrderService.getOrderSummary).toHaveBeenCalledWith(undefined);
      expect(mockRes.status).toHaveBeenCalledWith(200);
      expect(mockRes.json).toHaveBeenCalledWith({
        success: true,
        data: mockSummary,
      });
    });

    it('returns 200 with summary data for specific date', async () => {
      mockReq.query = { date: '2025-12-24' };
      mockedOrderService.getOrderSummary.mockResolvedValueOnce(mockSummary);

      await controller.getOrderSummary(mockReq as Request, mockRes as Response);

      expect(mockedOrderService.getOrderSummary).toHaveBeenCalledWith('2025-12-24');
      expect(mockRes.status).toHaveBeenCalledWith(200);
    });

    it('returns 500 for internal server errors', async () => {
      mockReq.query = {};
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      mockedOrderService.getOrderSummary.mockRejectedValueOnce(new Error('Database error'));

      await controller.getOrderSummary(mockReq as Request, mockRes as Response);

      expect(mockRes.status).toHaveBeenCalledWith(500);
      expect(mockRes.json).toHaveBeenCalledWith({
        success: false,
        error: 'InternalServerError',
        message: 'Failed to fetch order summary',
      });
      expect(consoleSpy).toHaveBeenCalled();
      consoleSpy.mockRestore();
    });
  });

  describe('getOrderHistory', () => {
    const mockHistoryResult = {
      orders: [
        {
          id: '660e8400-e29b-41d4-a716-446655440000',
          customerName: 'John Doe',
          customerPhone: '+1234567890',
          deliveryAddress: '123 Main St',
          totalPrice: 25.99,
          status: 'COMPLETED',
          paymentMethod: 'COD',
          userId: null,
          createdAt: new Date(),
          updatedAt: new Date(),
          items: [],
        },
      ],
      pagination: {
        page: 1,
        limit: 20,
        total: 1,
        totalPages: 1,
      },
    };

    it('returns 200 with paginated history data', async () => {
      mockReq.query = { page: '1', limit: '20' };
      mockedOrderService.getOrderHistory.mockResolvedValueOnce(mockHistoryResult);

      await controller.getOrderHistory(mockReq as Request, mockRes as Response);

      expect(mockedOrderService.getOrderHistory).toHaveBeenCalledWith({ page: 1, limit: 20 });
      expect(mockRes.status).toHaveBeenCalledWith(200);
      expect(mockRes.json).toHaveBeenCalledWith({
        success: true,
        data: mockHistoryResult.orders,
        pagination: mockHistoryResult.pagination,
      });
    });

    it('returns 200 with default pagination when no params provided', async () => {
      mockReq.query = {};
      mockedOrderService.getOrderHistory.mockResolvedValueOnce(mockHistoryResult);

      await controller.getOrderHistory(mockReq as Request, mockRes as Response);

      expect(mockedOrderService.getOrderHistory).toHaveBeenCalledWith({ page: 1, limit: 20 });
      expect(mockRes.status).toHaveBeenCalledWith(200);
    });

    it('returns 200 with empty array when no history orders', async () => {
      mockReq.query = {};
      const emptyResult = {
        orders: [],
        pagination: { page: 1, limit: 20, total: 0, totalPages: 0 },
      };
      mockedOrderService.getOrderHistory.mockResolvedValueOnce(emptyResult);

      await controller.getOrderHistory(mockReq as Request, mockRes as Response);

      expect(mockRes.status).toHaveBeenCalledWith(200);
      expect(mockRes.json).toHaveBeenCalledWith({
        success: true,
        data: [],
        pagination: emptyResult.pagination,
      });
    });

    it('returns 500 for internal server errors', async () => {
      mockReq.query = {};
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      mockedOrderService.getOrderHistory.mockRejectedValueOnce(new Error('Database error'));

      await controller.getOrderHistory(mockReq as Request, mockRes as Response);

      expect(mockRes.status).toHaveBeenCalledWith(500);
      expect(mockRes.json).toHaveBeenCalledWith({
        success: false,
        error: 'InternalServerError',
        message: 'Failed to fetch order history',
      });
      expect(consoleSpy).toHaveBeenCalled();
      consoleSpy.mockRestore();
    });
  });

  describe('getCustomerOrders', () => {
    const mockCustomerOrdersResult = {
      orders: [
        {
          id: '660e8400-e29b-41d4-a716-446655440000',
          createdAt: new Date('2025-01-02T10:00:00'),
          totalPrice: 25.99,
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
    };

    it('returns 200 with paginated customer orders', async () => {
      mockReq.userId = 'user-123';
      mockReq.query = { page: '1', limit: '20' };
      mockedOrderService.getCustomerOrders.mockResolvedValueOnce(mockCustomerOrdersResult);

      await controller.getCustomerOrders(mockReq as Request, mockRes as Response);

      expect(mockedOrderService.getCustomerOrders).toHaveBeenCalledWith('user-123', { page: 1, limit: 20 });
      expect(mockRes.status).toHaveBeenCalledWith(200);
      expect(mockRes.json).toHaveBeenCalledWith({
        success: true,
        data: mockCustomerOrdersResult.orders,
        pagination: mockCustomerOrdersResult.pagination,
      });
    });

    it('returns 200 with default pagination when no params provided', async () => {
      mockReq.userId = 'user-123';
      mockReq.query = {};
      mockedOrderService.getCustomerOrders.mockResolvedValueOnce(mockCustomerOrdersResult);

      await controller.getCustomerOrders(mockReq as Request, mockRes as Response);

      expect(mockedOrderService.getCustomerOrders).toHaveBeenCalledWith('user-123', { page: 1, limit: 20 });
      expect(mockRes.status).toHaveBeenCalledWith(200);
    });

    it('returns 200 with empty array when customer has no orders', async () => {
      mockReq.userId = 'user-no-orders';
      mockReq.query = {};
      const emptyResult = {
        orders: [],
        pagination: { page: 1, limit: 20, total: 0, totalPages: 0 },
      };
      mockedOrderService.getCustomerOrders.mockResolvedValueOnce(emptyResult);

      await controller.getCustomerOrders(mockReq as Request, mockRes as Response);

      expect(mockRes.status).toHaveBeenCalledWith(200);
      expect(mockRes.json).toHaveBeenCalledWith({
        success: true,
        data: [],
        pagination: emptyResult.pagination,
      });
    });

    it('returns 401 when userId is not present (unauthenticated)', async () => {
      mockReq.userId = undefined;
      mockReq.query = {};

      await controller.getCustomerOrders(mockReq as Request, mockRes as Response);

      expect(mockedOrderService.getCustomerOrders).not.toHaveBeenCalled();
      expect(mockRes.status).toHaveBeenCalledWith(401);
      expect(mockRes.json).toHaveBeenCalledWith({
        success: false,
        error: 'Unauthorized',
        message: 'Authentication required',
      });
    });

    it('clamps page to minimum of 1', async () => {
      mockReq.userId = 'user-123';
      mockReq.query = { page: '0', limit: '20' };
      mockedOrderService.getCustomerOrders.mockResolvedValueOnce(mockCustomerOrdersResult);

      await controller.getCustomerOrders(mockReq as Request, mockRes as Response);

      expect(mockedOrderService.getCustomerOrders).toHaveBeenCalledWith('user-123', { page: 1, limit: 20 });
    });

    it('clamps limit to maximum of 100', async () => {
      mockReq.userId = 'user-123';
      mockReq.query = { page: '1', limit: '500' };
      mockedOrderService.getCustomerOrders.mockResolvedValueOnce(mockCustomerOrdersResult);

      await controller.getCustomerOrders(mockReq as Request, mockRes as Response);

      expect(mockedOrderService.getCustomerOrders).toHaveBeenCalledWith('user-123', { page: 1, limit: 100 });
    });

    it('returns 500 for internal server errors', async () => {
      mockReq.userId = 'user-123';
      mockReq.query = {};
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      mockedOrderService.getCustomerOrders.mockRejectedValueOnce(new Error('Database error'));

      await controller.getCustomerOrders(mockReq as Request, mockRes as Response);

      expect(mockRes.status).toHaveBeenCalledWith(500);
      expect(mockRes.json).toHaveBeenCalledWith({
        success: false,
        error: 'InternalServerError',
        message: 'Failed to fetch customer orders',
      });
      expect(consoleSpy).toHaveBeenCalled();
      consoleSpy.mockRestore();
    });
  });
});
