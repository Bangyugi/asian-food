import type { Request, Response } from 'express';
import { ZodError } from 'zod';
import { orderService } from './orders.service';
import { getIO } from '../../lib/socket';

/** Helper to check if error is a Zod validation error */
const isZodError = (error: unknown): error is ZodError => error instanceof ZodError;

interface PrismaError extends Error {
  code?: string;
}

export class OrdersController {
  async create(req: Request, res: Response): Promise<void> {
    try {
      // Giả sử ordersService.create trả về đơn hàng đã tạo
      const order = await orderService.createOrder(req.body);

      // Removed manual socket emit here as it is handled in the service layer 
      // to ensure complete data (including dish relations) is sent to the client.

      res.status(201).json({
        success: true,
        data: order,
        message: 'Order created successfully'
      });
    } catch (error) {
      console.error('Create order error:', error);
      res.status(500).json({
        success: false,
        error: 'Internal server error'
      });
    }
  }

  async getCustomerOrders(req: Request, res: Response): Promise<void> {
    try {
      const userId = req.userId;

      // Check authentication
      if (!userId) {
        res.status(401).json({
          success: false,
          error: 'Unauthorized',
          message: 'Authentication required',
        });
        return;
      }

      const rawPage = req.query.page ? parseInt(req.query.page as string, 10) : 1;
      const rawLimit = req.query.limit ? parseInt(req.query.limit as string, 10) : 20;

      // Validate pagination params
      const page = Math.max(1, isNaN(rawPage) ? 1 : rawPage);
      const limit = Math.min(100, Math.max(1, isNaN(rawLimit) ? 20 : rawLimit));

      const result = await orderService.getCustomerOrders(userId, { page, limit });

      res.status(200).json({
        success: true,
        data: result.orders,
        pagination: result.pagination,
      });
    } catch (error) {
      console.error('Error fetching customer orders:', error);
      res.status(500).json({
        success: false,
        error: 'InternalServerError',
        message: 'Failed to fetch customer orders',
      });
    }
  }

  async getOrderById(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const order = await orderService.getOrderById(id);

      if (!order) {
        res.status(404).json({
          success: false,
          error: 'NotFoundError',
          message: 'Order not found',
        });
        return;
      }

      // Security check: If user is authenticated as CUSTOMER, ensure they can only access their own orders
      // or guest orders (userId: null)
      if (req.userId && req.userRole === 'CUSTOMER') {
        // CUSTOMER can only access orders where:
        // 1. order.userId matches their userId, OR
        // 2. order.userId is null (guest order - can be accessed by anyone)
        if (order.userId !== null && order.userId !== req.userId) {
          res.status(403).json({
            success: false,
            error: 'Forbidden',
            message: 'You do not have permission to view this order',
          });
          return;
        }
      }

      res.status(200).json({
        success: true,
        data: order,
      });
    } catch (error) {
      // Handle invalid UUID format
      if (isZodError(error)) {
        res.status(400).json({
          success: false,
          error: 'ValidationError',
          message: error.errors.map((e) => e.message).join(', '),
          details: error.errors,
        });
        return;
      }

      console.error('Error fetching order:', error);
      res.status(500).json({
        success: false,
        error: 'InternalServerError',
        message: 'Failed to fetch order',
      });
    }
  }

  async getActiveOrders(req: Request, res: Response): Promise<void> {
    try {
      const orders = await orderService.getActiveOrders();

      res.status(200).json({
        success: true,
        data: orders,
      });
    } catch (error) {
      console.error('Error fetching active orders:', error);
      res.status(500).json({
        success: false,
        error: 'InternalServerError',
        message: 'Failed to fetch active orders',
      });
    }
  }

  async createOrder(req: Request, res: Response): Promise<void> {
    try {
      // If user is authenticated (via optionalAuthMiddleware), attach userId to the order
      const orderData = {
        ...req.body,
        ...(req.userId && { userId: req.userId }),
      };

      const order = await orderService.createOrder(orderData);

      res.status(201).json({
        success: true,
        data: order,
        message: 'Order created successfully',
      });
    } catch (error) {
      if (error instanceof ZodError) {
        res.status(400).json({
          success: false,
          error: 'ValidationError',
          message: error.errors.map((e) => e.message).join(', '),
          details: error.errors,
        });
        return;
      }

      console.error('Error creating order:', error);
      res.status(500).json({
        success: false,
        error: 'InternalServerError',
        message: 'Failed to create order',
      });
    }
  }

  async updateOrderStatus(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { status } = req.body;
      const order = await orderService.updateOrderStatus(id, status);

      res.status(200).json({
        success: true,
        data: order,
        message: 'Order status updated successfully',
      });
    } catch (error) {
      if (error instanceof ZodError) {
        res.status(400).json({
          success: false,
          error: 'ValidationError',
          message: error.errors.map((e) => e.message).join(', '),
          details: error.errors,
        });
        return;
      }

      // Handle Prisma "record not found" error
      if ((error as PrismaError).code === 'P2025') {
        res.status(404).json({
          success: false,
          error: 'NotFoundError',
          message: 'Order not found',
        });
        return;
      }

      console.error('Error updating order status:', error);
      res.status(500).json({
        success: false,
        error: 'InternalServerError',
        message: 'Failed to update order status',
      });
    }
  }

  async getOrderSummary(req: Request, res: Response): Promise<void> {
    try {
      const { date } = req.query;
      const summary = await orderService.getOrderSummary(date as string | undefined);

      res.status(200).json({
        success: true,
        data: summary,
      });
    } catch (error) {
      console.error('Error fetching order summary:', error);
      res.status(500).json({
        success: false,
        error: 'InternalServerError',
        message: 'Failed to fetch order summary',
      });
    }
  }

  async getOrderHistory(req: Request, res: Response): Promise<void> {
    try {
      const rawPage = req.query.page ? parseInt(req.query.page as string, 10) : 1;
      const rawLimit = req.query.limit ? parseInt(req.query.limit as string, 10) : 20;

      // Validate pagination params
      const page = Math.max(1, isNaN(rawPage) ? 1 : rawPage);
      const limit = Math.min(100, Math.max(1, isNaN(rawLimit) ? 20 : rawLimit));

      const result = await orderService.getOrderHistory({ page, limit });

      res.status(200).json({
        success: true,
        data: result.orders,
        pagination: result.pagination,
      });
    } catch (error) {
      console.error('Error fetching order history:', error);
      res.status(500).json({
        success: false,
        error: 'InternalServerError',
        message: 'Failed to fetch order history',
      });
    }
  }
}

export const ordersController = new OrdersController();