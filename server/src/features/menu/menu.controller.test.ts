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
    },
    user: {
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
  },
}));

import prisma from '../../lib/prisma';

const mockPrisma = vi.mocked(prisma);

describe('Menu Controller', () => {
  const mockDishes = [
    {
      id: 'dish-1',
      name: 'Pho Bo',
      description: 'Traditional Vietnamese beef noodle soup',
      price: 12.99,
      category: Category.NOODLES,
      image: '/images/dishes/pho-bo.jpg',
      isAvailable: true,
      isDeleted: false,
      createdAt: new Date('2025-01-01'),
      updatedAt: new Date('2025-01-01'),
    },
    {
      id: 'dish-2',
      name: 'Pad Thai',
      description: 'Classic Thai stir-fried rice noodles',
      price: 14.99,
      category: Category.NOODLES,
      image: '/images/dishes/pad-thai.jpg',
      isAvailable: true,
      isDeleted: false,
      createdAt: new Date('2025-01-01'),
      updatedAt: new Date('2025-01-01'),
    },
    {
      id: 'dish-3',
      name: 'Com Tam',
      description: 'Vietnamese broken rice',
      price: 13.99,
      category: Category.RICE,
      image: '/images/dishes/com-tam.jpg',
      isAvailable: true,
      isDeleted: false,
      createdAt: new Date('2025-01-01'),
      updatedAt: new Date('2025-01-01'),
    },
    {
      id: 'dish-4',
      name: 'Spring Rolls',
      description: 'Fresh Vietnamese spring rolls',
      price: 8.99,
      category: Category.APPETIZERS,
      image: '/images/dishes/spring-rolls.jpg',
      isAvailable: false,
      isDeleted: false,
      createdAt: new Date('2025-01-01'),
      updatedAt: new Date('2025-01-01'),
    },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('GET /api/dishes', () => {
    it('should return all dishes', async () => {
      (mockPrisma.dish.findMany as Mock).mockResolvedValue(mockDishes);

      const response = await request(app).get('/api/dishes');

      expect(response.status).toBe(200);
      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBe(4);
      expect(response.body[0]).toHaveProperty('id');
      expect(response.body[0]).toHaveProperty('name');
      expect(response.body[0]).toHaveProperty('description');
      expect(response.body[0]).toHaveProperty('price');
      expect(response.body[0]).toHaveProperty('category');
      expect(response.body[0]).toHaveProperty('image');
      expect(response.body[0]).toHaveProperty('isAvailable');
    });

    it('should return dishes filtered by category NOODLES', async () => {
      const noodleDishes = mockDishes.filter((d) => d.category === Category.NOODLES);
      (mockPrisma.dish.findMany as Mock).mockResolvedValue(noodleDishes);

      const response = await request(app).get('/api/dishes?category=NOODLES');

      expect(response.status).toBe(200);
      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBe(2);
      expect(mockPrisma.dish.findMany).toHaveBeenCalledWith({
        where: { isDeleted: false, category: Category.NOODLES },
        orderBy: { name: 'asc' },
      });
    });

    it('should return dishes filtered by category RICE', async () => {
      const riceDishes = mockDishes.filter((d) => d.category === Category.RICE);
      (mockPrisma.dish.findMany as Mock).mockResolvedValue(riceDishes);

      const response = await request(app).get('/api/dishes?category=RICE');

      expect(response.status).toBe(200);
      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBe(1);
      expect(response.body[0].name).toBe('Com Tam');
    });

    it('should return dishes filtered by category APPETIZERS', async () => {
      const appetizerDishes = mockDishes.filter((d) => d.category === Category.APPETIZERS);
      (mockPrisma.dish.findMany as Mock).mockResolvedValue(appetizerDishes);

      const response = await request(app).get('/api/dishes?category=APPETIZERS');

      expect(response.status).toBe(200);
      expect(Array.isArray(response.body)).toBe(true);
    });

    it('should return 400 for invalid category', async () => {
      const response = await request(app).get('/api/dishes?category=INVALID');

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('ValidationError');
      expect(response.body.message).toContain('Invalid category');
      expect(response.body.status).toBe(400);
    });

    it('should return empty array when no dishes found', async () => {
      (mockPrisma.dish.findMany as Mock).mockResolvedValue([]);

      const response = await request(app).get('/api/dishes?category=DESSERTS');

      expect(response.status).toBe(200);
      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBe(0);
    });

    it('should handle database errors gracefully', async () => {
      (mockPrisma.dish.findMany as Mock).mockRejectedValue(new Error('Database connection failed'));

      const response = await request(app).get('/api/dishes');

      expect(response.status).toBe(500);
      expect(response.body.error).toBe('InternalServerError');
      expect(response.body.message).toBe('Failed to fetch dishes');
    });

    it('should call findMany with isDeleted filter when category not provided', async () => {
      (mockPrisma.dish.findMany as Mock).mockResolvedValue(mockDishes);

      await request(app).get('/api/dishes');

      expect(mockPrisma.dish.findMany).toHaveBeenCalledWith({
        where: { isDeleted: false },
        orderBy: { name: 'asc' },
      });
    });
  });

  describe('GET /api/dishes/:id', () => {
    const validUuid = '550e8400-e29b-41d4-a716-446655440000';

    it('should return a single dish by ID', async () => {
      (mockPrisma.dish.findUnique as Mock).mockResolvedValue({ ...mockDishes[0], id: validUuid });

      const response = await request(app).get(`/api/dishes/${validUuid}`);

      expect(response.status).toBe(200);
      expect(response.body.id).toBe(validUuid);
      expect(response.body.name).toBe('Pho Bo');
      expect(mockPrisma.dish.findUnique).toHaveBeenCalledWith({
        where: { id: validUuid },
      });
    });

    it('should return 400 for invalid UUID format', async () => {
      const response = await request(app).get('/api/dishes/invalid-uuid');

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('ValidationError');
      expect(response.body.message).toContain('Invalid dish ID format');
      expect(mockPrisma.dish.findUnique).not.toHaveBeenCalled();
    });

    it('should return 400 for malformed UUID', async () => {
      const response = await request(app).get('/api/dishes/123-456-789');

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('ValidationError');
    });

    it('should return 404 when dish not found', async () => {
      (mockPrisma.dish.findUnique as Mock).mockResolvedValue(null);

      const response = await request(app).get(`/api/dishes/${validUuid}`);

      expect(response.status).toBe(404);
      expect(response.body.error).toBe('NotFound');
      expect(response.body.message).toBe('Dish not found');
    });

    it('should handle database errors gracefully', async () => {
      (mockPrisma.dish.findUnique as Mock).mockRejectedValue(new Error('Database error'));

      const response = await request(app).get(`/api/dishes/${validUuid}`);

      expect(response.status).toBe(500);
      expect(response.body.error).toBe('InternalServerError');
      expect(response.body.message).toBe('Failed to fetch dish');
    });
  });

  describe('Category Filter Validation', () => {
    it('should accept SOUPS category', async () => {
      (mockPrisma.dish.findMany as Mock).mockResolvedValue([]);

      const response = await request(app).get('/api/dishes?category=SOUPS');

      expect(response.status).toBe(200);
      expect(mockPrisma.dish.findMany).toHaveBeenCalledWith({
        where: { isDeleted: false, category: Category.SOUPS },
        orderBy: { name: 'asc' },
      });
    });

    it('should accept DESSERTS category', async () => {
      (mockPrisma.dish.findMany as Mock).mockResolvedValue([]);

      const response = await request(app).get('/api/dishes?category=DESSERTS');

      expect(response.status).toBe(200);
      expect(mockPrisma.dish.findMany).toHaveBeenCalledWith({
        where: { isDeleted: false, category: Category.DESSERTS },
        orderBy: { name: 'asc' },
      });
    });

    it('should accept DRINKS category', async () => {
      (mockPrisma.dish.findMany as Mock).mockResolvedValue([]);

      const response = await request(app).get('/api/dishes?category=DRINKS');

      expect(response.status).toBe(200);
      expect(mockPrisma.dish.findMany).toHaveBeenCalledWith({
        where: { isDeleted: false, category: Category.DRINKS },
        orderBy: { name: 'asc' },
      });
    });

    it('should reject lowercase category', async () => {
      const response = await request(app).get('/api/dishes?category=noodles');

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('ValidationError');
    });

    it('should reject empty category string', async () => {
      const response = await request(app).get('/api/dishes?category=');

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('ValidationError');
    });
  });
});
