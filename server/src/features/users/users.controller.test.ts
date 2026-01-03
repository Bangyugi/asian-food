import { describe, it, expect, beforeEach, vi, type Mock } from 'vitest';
import request from 'supertest';
import app from '../../app';

// Mock Prisma
vi.mock('../../lib/prisma', () => ({
  default: {
    user: {
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
  },
}));

import prisma from '../../lib/prisma';
import { authService } from '../auth';

const mockPrisma = vi.mocked(prisma);

describe('Users Controller', () => {
  const mockUser = {
    id: 'user-123',
    email: 'test@example.com',
    password: 'hashed-password',
    name: 'Test User',
    phone: '1234567890',
    role: 'CUSTOMER' as const,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  // Generate a valid token for authenticated requests
  const validToken = authService.generateToken(mockUser.id);

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('GET /api/users/profile', () => {
    it('should return user profile for authenticated user', async () => {
      // First call: auth middleware checks user role
      // Second call: controller gets user profile
      (mockPrisma.user.findUnique as Mock)
        .mockResolvedValueOnce({ role: 'CUSTOMER' })  // auth middleware
        .mockResolvedValueOnce(mockUser);              // controller

      const response = await request(app)
        .get('/api/users/profile')
        .set('Authorization', `Bearer ${validToken}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.user.id).toBe(mockUser.id);
      expect(response.body.data.user.email).toBe(mockUser.email);
      expect(response.body.data.user.name).toBe(mockUser.name);
      expect(response.body.data.user.phone).toBe(mockUser.phone);
      // Password should not be in response
      expect(response.body.data.user.password).toBeUndefined();
    });

    it('should return 401 without auth token', async () => {
      const response = await request(app).get('/api/users/profile');

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Authentication required');
    });

    it('should return 401 with invalid token', async () => {
      const response = await request(app)
        .get('/api/users/profile')
        .set('Authorization', 'Bearer invalid-token');

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Invalid or expired token');
    });

    it('should return 401 with malformed auth header', async () => {
      const response = await request(app)
        .get('/api/users/profile')
        .set('Authorization', 'InvalidFormat token');

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Authentication required');
    });

    it('should return 404 if user not found', async () => {
      // Auth middleware finds user role, but controller finds null
      (mockPrisma.user.findUnique as Mock)
        .mockResolvedValueOnce({ role: 'CUSTOMER' })  // auth middleware
        .mockResolvedValueOnce(null);                  // controller

      const response = await request(app)
        .get('/api/users/profile')
        .set('Authorization', `Bearer ${validToken}`);

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('User not found');
    });
  });

  describe('PATCH /api/users/profile', () => {
    it('should update user name successfully', async () => {
      const updatedUser = { ...mockUser, name: 'Updated Name' };
      // Mock auth middleware's user lookup first
      (mockPrisma.user.findUnique as Mock).mockResolvedValueOnce({ role: 'CUSTOMER' });
      (mockPrisma.user.update as Mock).mockResolvedValue(updatedUser);

      const response = await request(app)
        .patch('/api/users/profile')
        .set('Authorization', `Bearer ${validToken}`)
        .send({ name: 'Updated Name' });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.user.name).toBe('Updated Name');
      expect(response.body.message).toBe('Profile updated successfully');
      // Password should not be in response
      expect(response.body.data.user.password).toBeUndefined();
    });

    it('should update user phone successfully', async () => {
      const updatedUser = { ...mockUser, phone: '0987654321' };
      // Mock auth middleware's user lookup first
      (mockPrisma.user.findUnique as Mock).mockResolvedValueOnce({ role: 'CUSTOMER' });
      (mockPrisma.user.update as Mock).mockResolvedValue(updatedUser);

      const response = await request(app)
        .patch('/api/users/profile')
        .set('Authorization', `Bearer ${validToken}`)
        .send({ phone: '0987654321' });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.user.phone).toBe('0987654321');
    });

    it('should update both name and phone together', async () => {
      const updatedUser = { ...mockUser, name: 'New Name', phone: '5555555555' };
      // Mock auth middleware's user lookup first
      (mockPrisma.user.findUnique as Mock).mockResolvedValueOnce({ role: 'CUSTOMER' });
      (mockPrisma.user.update as Mock).mockResolvedValue(updatedUser);

      const response = await request(app)
        .patch('/api/users/profile')
        .set('Authorization', `Bearer ${validToken}`)
        .send({ name: 'New Name', phone: '5555555555' });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.user.name).toBe('New Name');
      expect(response.body.data.user.phone).toBe('5555555555');
    });

    it('should allow setting phone to null', async () => {
      const updatedUser = { ...mockUser, phone: null };
      // Mock auth middleware's user lookup first
      (mockPrisma.user.findUnique as Mock).mockResolvedValueOnce({ role: 'CUSTOMER' });
      (mockPrisma.user.update as Mock).mockResolvedValue(updatedUser);

      const response = await request(app)
        .patch('/api/users/profile')
        .set('Authorization', `Bearer ${validToken}`)
        .send({ phone: null });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.user.phone).toBeNull();
    });

    it('should return 401 without auth token', async () => {
      const response = await request(app)
        .patch('/api/users/profile')
        .send({ name: 'New Name' });

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Authentication required');
    });

    it('should return 401 with invalid token', async () => {
      const response = await request(app)
        .patch('/api/users/profile')
        .set('Authorization', 'Bearer invalid-token')
        .send({ name: 'New Name' });

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Invalid or expired token');
    });

    it('should return 400 for empty name', async () => {
      // Mock auth middleware's user lookup first
      (mockPrisma.user.findUnique as Mock).mockResolvedValueOnce({ role: 'CUSTOMER' });

      const response = await request(app)
        .patch('/api/users/profile')
        .set('Authorization', `Bearer ${validToken}`)
        .send({ name: '' });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Validation failed');
      expect(response.body.details.name).toBeDefined();
    });

    it('should return 400 for name exceeding max length', async () => {
      const longName = 'a'.repeat(101);
      // Mock auth middleware's user lookup first
      (mockPrisma.user.findUnique as Mock).mockResolvedValueOnce({ role: 'CUSTOMER' });

      const response = await request(app)
        .patch('/api/users/profile')
        .set('Authorization', `Bearer ${validToken}`)
        .send({ name: longName });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Validation failed');
      expect(response.body.details.name).toBeDefined();
    });

    it('should accept valid name at max length boundary', async () => {
      const maxLengthName = 'a'.repeat(100);
      const updatedUser = { ...mockUser, name: maxLengthName };
      // Mock auth middleware's user lookup first
      (mockPrisma.user.findUnique as Mock).mockResolvedValueOnce({ role: 'CUSTOMER' });
      (mockPrisma.user.update as Mock).mockResolvedValue(updatedUser);

      const response = await request(app)
        .patch('/api/users/profile')
        .set('Authorization', `Bearer ${validToken}`)
        .send({ name: maxLengthName });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.user.name).toBe(maxLengthName);
    });
  });

  describe('Auth Middleware Protection', () => {
    it('should protect GET /api/users/profile route', async () => {
      // Without token
      const response = await request(app).get('/api/users/profile');
      expect(response.status).toBe(401);
    });

    it('should protect PATCH /api/users/profile route', async () => {
      // Without token
      const response = await request(app)
        .patch('/api/users/profile')
        .send({ name: 'Test' });
      expect(response.status).toBe(401);
    });

    it('should extract userId from token and pass to handler', async () => {
      // Mock auth middleware's user lookup first, then controller's lookup
      (mockPrisma.user.findUnique as Mock)
        .mockResolvedValueOnce({ role: 'CUSTOMER' })  // auth middleware
        .mockResolvedValueOnce(mockUser);              // controller

      await request(app)
        .get('/api/users/profile')
        .set('Authorization', `Bearer ${validToken}`);

      // Auth middleware calls findUnique for role, then controller calls for profile
      // Both should be called with the correct user ID from token
      expect(mockPrisma.user.findUnique).toHaveBeenCalledWith({
        where: { id: mockUser.id },
        select: { role: true },
      });
    });
  });
});
