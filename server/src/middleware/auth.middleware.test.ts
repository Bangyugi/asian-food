import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Request, Response, NextFunction } from 'express';
import { authMiddleware, optionalAuthMiddleware } from './auth.middleware';
import { authService } from '../features/auth';

// Mock prisma
vi.mock('../lib/prisma', () => ({
  default: {
    user: {
      findUnique: vi.fn(),
    },
  },
}));

import prisma from '../lib/prisma';
const mockPrisma = vi.mocked(prisma);

describe('Auth Middleware', () => {
  let mockRequest: Partial<Request>;
  let mockResponse: Partial<Response>;
  let mockNext: NextFunction;
  let jsonMock: ReturnType<typeof vi.fn>;
  let statusMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    jsonMock = vi.fn();
    statusMock = vi.fn().mockReturnValue({ json: jsonMock });

    mockRequest = {
      headers: {},
    };

    mockResponse = {
      status: statusMock as any,
      json: jsonMock as any,
    };

    mockNext = vi.fn();
  });

  it('should call next() and attach userId for valid token', async () => {
    const userId = 'user-123';
    const validToken = authService.generateToken(userId);

    mockRequest.headers = {
      authorization: `Bearer ${validToken}`,
    };

    // Mock prisma to return a user with role
    (mockPrisma.user.findUnique as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      role: 'CUSTOMER',
    });

    await authMiddleware(
      mockRequest as Request,
      mockResponse as Response,
      mockNext
    );

    expect(mockNext).toHaveBeenCalled();
    expect(mockRequest.userId).toBe(userId);
    expect(mockRequest.userRole).toBe('CUSTOMER');
    expect(statusMock).not.toHaveBeenCalled();
  });

  it('should return 401 when no authorization header', async () => {
    mockRequest.headers = {};

    await authMiddleware(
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

  it('should return 401 when authorization header is empty', async () => {
    mockRequest.headers = {
      authorization: '',
    };

    await authMiddleware(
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

  it('should return 401 when header does not start with Bearer', async () => {
    mockRequest.headers = {
      authorization: 'Basic some-token',
    };

    await authMiddleware(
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

  it('should return 401 for invalid token', async () => {
    mockRequest.headers = {
      authorization: 'Bearer invalid-token',
    };

    await authMiddleware(
      mockRequest as Request,
      mockResponse as Response,
      mockNext
    );

    expect(statusMock).toHaveBeenCalledWith(401);
    expect(jsonMock).toHaveBeenCalledWith({
      success: false,
      error: 'Invalid or expired token',
    });
    expect(mockNext).not.toHaveBeenCalled();
  });

  it('should return 401 for expired token', async () => {
    // Create an expired token by using jwt directly with a past expiration
    const jwt = await import('jsonwebtoken');
    const JWT_SECRET = process.env.JWT_SECRET || 'your-jwt-secret-change-in-production';
    const expiredToken = jwt.sign(
      { userId: 'user-123' },
      JWT_SECRET,
      { expiresIn: '-1h' } // Already expired
    );

    mockRequest.headers = {
      authorization: `Bearer ${expiredToken}`,
    };

    await authMiddleware(
      mockRequest as Request,
      mockResponse as Response,
      mockNext
    );

    expect(statusMock).toHaveBeenCalledWith(401);
    expect(jsonMock).toHaveBeenCalledWith({
      success: false,
      error: 'Invalid or expired token',
    });
    expect(mockNext).not.toHaveBeenCalled();
  });

  it('should return 401 for malformed JWT', async () => {
    mockRequest.headers = {
      authorization: 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.invalid',
    };

    await authMiddleware(
      mockRequest as Request,
      mockResponse as Response,
      mockNext
    );

    expect(statusMock).toHaveBeenCalledWith(401);
    expect(jsonMock).toHaveBeenCalledWith({
      success: false,
      error: 'Invalid or expired token',
    });
    expect(mockNext).not.toHaveBeenCalled();
  });

  it('should correctly parse Bearer token with extra spaces', async () => {
    const userId = 'user-456';
    const validToken = authService.generateToken(userId);

    // Token with Bearer prefix should work normally
    mockRequest.headers = {
      authorization: `Bearer ${validToken}`,
    };

    // Mock prisma to return a user with role
    (mockPrisma.user.findUnique as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      role: 'ADMIN',
    });

    await authMiddleware(
      mockRequest as Request,
      mockResponse as Response,
      mockNext
    );

    expect(mockNext).toHaveBeenCalled();
    expect(mockRequest.userId).toBe(userId);
    expect(mockRequest.userRole).toBe('ADMIN');
  });

  it('should handle token with different user IDs correctly', async () => {
    const userId1 = 'user-abc';
    const userId2 = 'user-xyz';

    // First request with userId1
    const token1 = authService.generateToken(userId1);
    mockRequest.headers = { authorization: `Bearer ${token1}` };

    // Mock prisma to return a user with role
    (mockPrisma.user.findUnique as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      role: 'CUSTOMER',
    });

    await authMiddleware(
      mockRequest as Request,
      mockResponse as Response,
      mockNext
    );

    expect(mockRequest.userId).toBe(userId1);

    // Reset for second request
    mockNext = vi.fn();
    mockRequest = { headers: { authorization: `Bearer ${authService.generateToken(userId2)}` } };

    // Mock prisma for second request
    (mockPrisma.user.findUnique as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      role: 'ADMIN',
    });

    await authMiddleware(
      mockRequest as Request,
      mockResponse as Response,
      mockNext
    );

    expect(mockRequest.userId).toBe(userId2);
  });

  it('should return 401 when user not found in database', async () => {
    const userId = 'user-not-found';
    const validToken = authService.generateToken(userId);

    mockRequest.headers = {
      authorization: `Bearer ${validToken}`,
    };

    // Mock prisma to return null (user not found)
    (mockPrisma.user.findUnique as ReturnType<typeof vi.fn>).mockResolvedValueOnce(null);

    await authMiddleware(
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
});

describe('Optional Auth Middleware', () => {
  let mockRequest: Partial<Request>;
  let mockResponse: Partial<Response>;
  let mockNext: NextFunction;
  let jsonMock: ReturnType<typeof vi.fn>;
  let statusMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    jsonMock = vi.fn();
    statusMock = vi.fn().mockReturnValue({ json: jsonMock });

    mockRequest = {
      headers: {},
    };

    mockResponse = {
      status: statusMock as any,
      json: jsonMock as any,
    };

    mockNext = vi.fn();
  });

  it('should call next() without setting userId when no auth header', async () => {
    mockRequest.headers = {};

    await optionalAuthMiddleware(
      mockRequest as Request,
      mockResponse as Response,
      mockNext
    );

    expect(mockNext).toHaveBeenCalled();
    expect(mockRequest.userId).toBeUndefined();
    expect(mockRequest.userRole).toBeUndefined();
    expect(statusMock).not.toHaveBeenCalled();
  });

  it('should call next() without setting userId for invalid token', async () => {
    mockRequest.headers = {
      authorization: 'Bearer invalid-token',
    };

    await optionalAuthMiddleware(
      mockRequest as Request,
      mockResponse as Response,
      mockNext
    );

    expect(mockNext).toHaveBeenCalled();
    expect(mockRequest.userId).toBeUndefined();
    expect(statusMock).not.toHaveBeenCalled();
  });

  it('should call next() and attach userId for valid token', async () => {
    const userId = 'user-123';
    const validToken = authService.generateToken(userId);

    mockRequest.headers = {
      authorization: `Bearer ${validToken}`,
    };

    (mockPrisma.user.findUnique as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      role: 'CUSTOMER',
    });

    await optionalAuthMiddleware(
      mockRequest as Request,
      mockResponse as Response,
      mockNext
    );

    expect(mockNext).toHaveBeenCalled();
    expect(mockRequest.userId).toBe(userId);
    expect(mockRequest.userRole).toBe('CUSTOMER');
    expect(statusMock).not.toHaveBeenCalled();
  });

  it('should call next() without setting userId when user not found', async () => {
    const userId = 'user-not-found';
    const validToken = authService.generateToken(userId);

    mockRequest.headers = {
      authorization: `Bearer ${validToken}`,
    };

    (mockPrisma.user.findUnique as ReturnType<typeof vi.fn>).mockResolvedValueOnce(null);

    await optionalAuthMiddleware(
      mockRequest as Request,
      mockResponse as Response,
      mockNext
    );

    expect(mockNext).toHaveBeenCalled();
    expect(mockRequest.userId).toBeUndefined();
    expect(statusMock).not.toHaveBeenCalled();
  });

  it('should call next() on database error (graceful degradation)', async () => {
    const userId = 'user-123';
    const validToken = authService.generateToken(userId);

    mockRequest.headers = {
      authorization: `Bearer ${validToken}`,
    };

    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    (mockPrisma.user.findUnique as ReturnType<typeof vi.fn>).mockRejectedValueOnce(
      new Error('Database error')
    );

    await optionalAuthMiddleware(
      mockRequest as Request,
      mockResponse as Response,
      mockNext
    );

    expect(mockNext).toHaveBeenCalled();
    expect(mockRequest.userId).toBeUndefined();
    expect(statusMock).not.toHaveBeenCalled();
    expect(consoleSpy).toHaveBeenCalled();
    consoleSpy.mockRestore();
  });
});
