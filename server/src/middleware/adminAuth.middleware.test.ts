import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Request, Response, NextFunction } from 'express';
import { adminAuthMiddleware } from './adminAuth.middleware';
import prisma from '../lib/prisma';

vi.mock('../lib/prisma', () => ({
  default: {
    user: {
      findUnique: vi.fn(),
    },
  },
}));

const mockedPrisma = vi.mocked(prisma);

describe('Admin Auth Middleware', () => {
  let mockRequest: Partial<Request>;
  let mockResponse: Partial<Response>;
  let mockNext: NextFunction;
  let jsonMock: ReturnType<typeof vi.fn>;
  let statusMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    jsonMock = vi.fn();
    statusMock = vi.fn().mockReturnValue({ json: jsonMock });

    mockRequest = {
      userId: 'user-123',
    };

    mockResponse = {
      status: statusMock as ReturnType<typeof vi.fn>,
      json: jsonMock as ReturnType<typeof vi.fn>,
    };

    mockNext = vi.fn();
    vi.clearAllMocks();
  });

  it('should call next() when user is ADMIN', async () => {
    mockedPrisma.user.findUnique.mockResolvedValueOnce({
      id: 'user-123',
      email: 'admin@example.com',
      password: 'hashed',
      name: 'Admin',
      phone: null,
      role: 'ADMIN',
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    await adminAuthMiddleware(
      mockRequest as Request,
      mockResponse as Response,
      mockNext
    );

    expect(mockedPrisma.user.findUnique).toHaveBeenCalledWith({
      where: { id: 'user-123' },
      select: { role: true },
    });
    expect(mockNext).toHaveBeenCalled();
    expect(statusMock).not.toHaveBeenCalled();
  });

  it('should return 403 when user is CUSTOMER', async () => {
    mockedPrisma.user.findUnique.mockResolvedValueOnce({
      id: 'user-123',
      email: 'customer@example.com',
      password: 'hashed',
      name: 'Customer',
      phone: null,
      role: 'CUSTOMER',
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    await adminAuthMiddleware(
      mockRequest as Request,
      mockResponse as Response,
      mockNext
    );

    expect(statusMock).toHaveBeenCalledWith(403);
    expect(jsonMock).toHaveBeenCalledWith({
      success: false,
      error: 'Admin access required',
    });
    expect(mockNext).not.toHaveBeenCalled();
  });

  it('should return 401 when userId is not present', async () => {
    mockRequest.userId = undefined;

    await adminAuthMiddleware(
      mockRequest as Request,
      mockResponse as Response,
      mockNext
    );

    expect(statusMock).toHaveBeenCalledWith(401);
    expect(jsonMock).toHaveBeenCalledWith({
      success: false,
      error: 'Authentication required',
    });
    expect(mockNext).not.toHaveBeenCalled();
  });

  it('should return 401 when user not found', async () => {
    mockedPrisma.user.findUnique.mockResolvedValueOnce(null);

    await adminAuthMiddleware(
      mockRequest as Request,
      mockResponse as Response,
      mockNext
    );

    expect(statusMock).toHaveBeenCalledWith(401);
    expect(jsonMock).toHaveBeenCalledWith({
      success: false,
      error: 'User not found',
    });
    expect(mockNext).not.toHaveBeenCalled();
  });

  it('should return 500 on database error', async () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    mockedPrisma.user.findUnique.mockRejectedValueOnce(new Error('DB Error'));

    await adminAuthMiddleware(
      mockRequest as Request,
      mockResponse as Response,
      mockNext
    );

    expect(statusMock).toHaveBeenCalledWith(500);
    expect(jsonMock).toHaveBeenCalledWith({
      success: false,
      error: 'Authorization error',
    });
    expect(mockNext).not.toHaveBeenCalled();
    consoleSpy.mockRestore();
  });
});
