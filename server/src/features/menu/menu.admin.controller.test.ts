import { describe, it, expect, beforeEach, vi, type Mock } from 'vitest';
import request from 'supertest';
import app from '../../app';
import { Category } from '@prisma/client';

// Mock Prisma
vi.mock('../../lib/prisma', () => ({
  default: {
    dish: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    user: {
      findUnique: vi.fn(),
    },
  },
}));

// Mock auth service
vi.mock('../auth/auth.service', () => ({
  authService: {
    verifyToken: vi.fn(),
  },
}));

import prisma from '../../lib/prisma';
import { authService } from '../auth/auth.service';

const mockPrisma = vi.mocked(prisma);
const mockAuthService = vi.mocked(authService);

describe('Menu Admin Controller', () => {
  const validUuid = '550e8400-e29b-41d4-a716-446655440000';
  const adminUserId = 'admin-user-id';

  const mockDish = {
    id: validUuid,
    name: 'Pho Bo',
    description: 'Traditional Vietnamese beef noodle soup',
    price: 12.99,
    category: Category.NOODLES,
    image: 'https://example.com/images/dishes/pho-bo.jpg',
    isAvailable: true,
    isDeleted: false,
    createdAt: new Date('2025-01-01'),
    updatedAt: new Date('2025-01-01'),
  };

  const validAdminToken = 'valid-admin-token';

  beforeEach(() => {
    vi.clearAllMocks();
  });

  // Helper to setup admin authentication
  const setupAdminAuth = () => {
    mockAuthService.verifyToken.mockReturnValue({ userId: adminUserId });
    mockPrisma.user.findUnique.mockResolvedValue({
      id: adminUserId,
      email: 'admin@example.com',
      password: 'hashed',
      name: 'Admin',
      phone: null,
      role: 'ADMIN',
      createdAt: new Date(),
      updatedAt: new Date(),
    });
  };

  // Helper to setup customer authentication
  const setupCustomerAuth = () => {
    mockAuthService.verifyToken.mockReturnValue({ userId: 'customer-id' });
    mockPrisma.user.findUnique.mockResolvedValue({
      id: 'customer-id',
      email: 'customer@example.com',
      password: 'hashed',
      name: 'Customer',
      phone: null,
      role: 'CUSTOMER',
      createdAt: new Date(),
      updatedAt: new Date(),
    });
  };

  describe('POST /api/admin/dishes - Create Dish', () => {
    const validCreateData = {
      name: 'New Dish',
      description: 'A delicious new dish',
      price: 15.99,
      category: 'NOODLES',
      image: 'https://example.com/images/dishes/new-dish.jpg',
      isAvailable: true,
    };

    it('should create a dish when admin is authenticated', async () => {
      setupAdminAuth();
      const createdDish = { ...mockDish, ...validCreateData, id: validUuid };
      (mockPrisma.dish.create as Mock).mockResolvedValue(createdDish);

      const response = await request(app)
        .post('/api/admin/dishes')
        .set('Authorization', `Bearer ${validAdminToken}`)
        .send(validCreateData);

      expect(response.status).toBe(201);
      expect(response.body.name).toBe(validCreateData.name);
      expect(mockPrisma.dish.create).toHaveBeenCalled();
    });

    it('should return 401 when no auth token provided', async () => {
      const response = await request(app)
        .post('/api/admin/dishes')
        .send(validCreateData);

      expect(response.status).toBe(401);
    });

    it('should return 403 when customer tries to create dish', async () => {
      setupCustomerAuth();

      const response = await request(app)
        .post('/api/admin/dishes')
        .set('Authorization', `Bearer ${validAdminToken}`)
        .send(validCreateData);

      expect(response.status).toBe(403);
    });

    it('should return 400 for invalid price (negative)', async () => {
      setupAdminAuth();

      const response = await request(app)
        .post('/api/admin/dishes')
        .set('Authorization', `Bearer ${validAdminToken}`)
        .send({ ...validCreateData, price: -10 });

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('ValidationError');
    });

    it('should return 400 for missing required fields', async () => {
      setupAdminAuth();

      const response = await request(app)
        .post('/api/admin/dishes')
        .set('Authorization', `Bearer ${validAdminToken}`)
        .send({ name: 'Only Name' });

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('ValidationError');
    });

    it('should return 400 for invalid category', async () => {
      setupAdminAuth();

      const response = await request(app)
        .post('/api/admin/dishes')
        .set('Authorization', `Bearer ${validAdminToken}`)
        .send({ ...validCreateData, category: 'INVALID' });

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('ValidationError');
    });
  });

  describe('PUT /api/admin/dishes/:id - Update Dish', () => {
    const updateData = {
      name: 'Updated Dish Name',
      price: 18.99,
    };

    it('should update a dish when admin is authenticated', async () => {
      setupAdminAuth();
      const updatedDish = { ...mockDish, ...updateData };
      (mockPrisma.dish.update as Mock).mockResolvedValue(updatedDish);

      const response = await request(app)
        .put(`/api/admin/dishes/${validUuid}`)
        .set('Authorization', `Bearer ${validAdminToken}`)
        .send(updateData);

      expect(response.status).toBe(200);
      expect(response.body.name).toBe(updateData.name);
      expect(response.body.price).toBe(updateData.price);
    });

    it('should return 401 when no auth token provided', async () => {
      const response = await request(app)
        .put(`/api/admin/dishes/${validUuid}`)
        .send(updateData);

      expect(response.status).toBe(401);
    });

    it('should return 403 when customer tries to update dish', async () => {
      setupCustomerAuth();

      const response = await request(app)
        .put(`/api/admin/dishes/${validUuid}`)
        .set('Authorization', `Bearer ${validAdminToken}`)
        .send(updateData);

      expect(response.status).toBe(403);
    });

    it('should return 400 for invalid UUID format', async () => {
      setupAdminAuth();

      const response = await request(app)
        .put('/api/admin/dishes/invalid-uuid')
        .set('Authorization', `Bearer ${validAdminToken}`)
        .send(updateData);

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('ValidationError');
    });

    it('should return 400 for negative price', async () => {
      setupAdminAuth();

      const response = await request(app)
        .put(`/api/admin/dishes/${validUuid}`)
        .set('Authorization', `Bearer ${validAdminToken}`)
        .send({ price: -5 });

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('ValidationError');
    });

    it('should return 404 when dish not found', async () => {
      setupAdminAuth();
      (mockPrisma.dish.update as Mock).mockRejectedValue({ code: 'P2025' });

      const response = await request(app)
        .put(`/api/admin/dishes/${validUuid}`)
        .set('Authorization', `Bearer ${validAdminToken}`)
        .send(updateData);

      expect(response.status).toBe(404);
    });
  });

  describe('DELETE /api/admin/dishes/:id - Delete Dish', () => {
    it('should soft delete a dish when admin is authenticated', async () => {
      setupAdminAuth();
      const softDeletedDish = { ...mockDish, isDeleted: true };
      (mockPrisma.dish.update as Mock).mockResolvedValue(softDeletedDish);

      const response = await request(app)
        .delete(`/api/admin/dishes/${validUuid}`)
        .set('Authorization', `Bearer ${validAdminToken}`);

      expect(response.status).toBe(200);
      expect(response.body.message).toBe('Dish deleted successfully');
    });

    it('should return 401 when no auth token provided', async () => {
      const response = await request(app)
        .delete(`/api/admin/dishes/${validUuid}`);

      expect(response.status).toBe(401);
    });

    it('should return 403 when customer tries to delete dish', async () => {
      setupCustomerAuth();

      const response = await request(app)
        .delete(`/api/admin/dishes/${validUuid}`)
        .set('Authorization', `Bearer ${validAdminToken}`);

      expect(response.status).toBe(403);
    });

    it('should return 400 for invalid UUID format', async () => {
      setupAdminAuth();

      const response = await request(app)
        .delete('/api/admin/dishes/invalid-uuid')
        .set('Authorization', `Bearer ${validAdminToken}`);

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('ValidationError');
    });

    it('should return 404 when dish not found', async () => {
      setupAdminAuth();
      // Soft delete uses prisma.dish.update, so mock that for 404
      (mockPrisma.dish.update as Mock).mockRejectedValue({ code: 'P2025' });

      const response = await request(app)
        .delete(`/api/admin/dishes/${validUuid}`)
        .set('Authorization', `Bearer ${validAdminToken}`);

      expect(response.status).toBe(404);
    });
  });

  describe('PATCH /api/admin/dishes/:id/availability - Toggle Availability', () => {
    it('should toggle availability to false when admin is authenticated', async () => {
      setupAdminAuth();
      const updatedDish = { ...mockDish, isAvailable: false };
      (mockPrisma.dish.update as Mock).mockResolvedValue(updatedDish);

      const response = await request(app)
        .patch(`/api/admin/dishes/${validUuid}/availability`)
        .set('Authorization', `Bearer ${validAdminToken}`)
        .send({ isAvailable: false });

      expect(response.status).toBe(200);
      expect(response.body.isAvailable).toBe(false);
    });

    it('should toggle availability to true when admin is authenticated', async () => {
      setupAdminAuth();
      const updatedDish = { ...mockDish, isAvailable: true };
      (mockPrisma.dish.update as Mock).mockResolvedValue(updatedDish);

      const response = await request(app)
        .patch(`/api/admin/dishes/${validUuid}/availability`)
        .set('Authorization', `Bearer ${validAdminToken}`)
        .send({ isAvailable: true });

      expect(response.status).toBe(200);
      expect(response.body.isAvailable).toBe(true);
    });

    it('should return 401 when no auth token provided', async () => {
      const response = await request(app)
        .patch(`/api/admin/dishes/${validUuid}/availability`)
        .send({ isAvailable: false });

      expect(response.status).toBe(401);
    });

    it('should return 403 when customer tries to toggle availability', async () => {
      setupCustomerAuth();

      const response = await request(app)
        .patch(`/api/admin/dishes/${validUuid}/availability`)
        .set('Authorization', `Bearer ${validAdminToken}`)
        .send({ isAvailable: false });

      expect(response.status).toBe(403);
    });

    it('should return 400 for invalid UUID format', async () => {
      setupAdminAuth();

      const response = await request(app)
        .patch('/api/admin/dishes/invalid-uuid/availability')
        .set('Authorization', `Bearer ${validAdminToken}`)
        .send({ isAvailable: false });

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('ValidationError');
    });

    it('should return 400 for missing isAvailable field', async () => {
      setupAdminAuth();

      const response = await request(app)
        .patch(`/api/admin/dishes/${validUuid}/availability`)
        .set('Authorization', `Bearer ${validAdminToken}`)
        .send({});

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('ValidationError');
    });

    it('should return 400 for non-boolean isAvailable', async () => {
      setupAdminAuth();

      const response = await request(app)
        .patch(`/api/admin/dishes/${validUuid}/availability`)
        .set('Authorization', `Bearer ${validAdminToken}`)
        .send({ isAvailable: 'yes' });

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('ValidationError');
    });

    it('should return 404 when dish not found', async () => {
      setupAdminAuth();
      (mockPrisma.dish.update as Mock).mockRejectedValue({ code: 'P2025' });

      const response = await request(app)
        .patch(`/api/admin/dishes/${validUuid}/availability`)
        .set('Authorization', `Bearer ${validAdminToken}`)
        .send({ isAvailable: false });

      expect(response.status).toBe(404);
    });
  });
});
