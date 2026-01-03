import { describe, it, expect, beforeEach, vi, type Mock } from 'vitest';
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
  },
}));

import prisma from '../../lib/prisma';
import { MenuService } from './menu.service';

const mockPrisma = vi.mocked(prisma);

describe('MenuService', () => {
  let menuService: MenuService;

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
    menuService = new MenuService();
  });

  describe('getAllDishes', () => {
    it('should return all dishes when no filter provided', async () => {
      (mockPrisma.dish.findMany as Mock).mockResolvedValue(mockDishes);

      const result = await menuService.getAllDishes();

      expect(result).toEqual(mockDishes);
      expect(mockPrisma.dish.findMany).toHaveBeenCalledWith({
        where: { isDeleted: false },
        orderBy: { name: 'asc' },
      });
    });

    it('should filter dishes by category', async () => {
      const noodleDishes = [mockDishes[0]];
      (mockPrisma.dish.findMany as Mock).mockResolvedValue(noodleDishes);

      const result = await menuService.getAllDishes({ category: Category.NOODLES });

      expect(result).toEqual(noodleDishes);
      expect(mockPrisma.dish.findMany).toHaveBeenCalledWith({
        where: { isDeleted: false, category: Category.NOODLES },
        orderBy: { name: 'asc' },
      });
    });

    it('should return empty array when no dishes match', async () => {
      (mockPrisma.dish.findMany as Mock).mockResolvedValue([]);

      const result = await menuService.getAllDishes({ category: Category.DESSERTS });

      expect(result).toEqual([]);
    });
  });

  describe('getDishById', () => {
    it('should return a dish by ID', async () => {
      (mockPrisma.dish.findUnique as Mock).mockResolvedValue(mockDishes[0]);

      const result = await menuService.getDishById('dish-1');

      expect(result).toEqual(mockDishes[0]);
      expect(mockPrisma.dish.findUnique).toHaveBeenCalledWith({
        where: { id: 'dish-1' },
      });
    });

    it('should return null when dish not found', async () => {
      (mockPrisma.dish.findUnique as Mock).mockResolvedValue(null);

      const result = await menuService.getDishById('non-existent');

      expect(result).toBeNull();
    });

    it('should return null when dish is soft-deleted', async () => {
      const softDeletedDish = { ...mockDishes[0], isDeleted: true };
      (mockPrisma.dish.findUnique as Mock).mockResolvedValue(softDeletedDish);

      const result = await menuService.getDishById('dish-1');

      expect(result).toBeNull();
    });
  });

  describe('createDish', () => {
    const createDishData = {
      name: 'New Dish',
      description: 'A delicious new dish',
      price: 15.99,
      category: Category.NOODLES,
      image: '/images/dishes/new-dish.jpg',
      isAvailable: true,
    };

    it('should create a new dish', async () => {
      const createdDish = {
        id: 'new-dish-id',
        ...createDishData,
        createdAt: new Date('2025-01-01'),
        updatedAt: new Date('2025-01-01'),
      };
      (mockPrisma.dish.create as Mock).mockResolvedValue(createdDish);

      const result = await menuService.createDish(createDishData);

      expect(result).toEqual(createdDish);
      expect(mockPrisma.dish.create).toHaveBeenCalledWith({
        data: createDishData,
      });
    });

    it('should create dish with isAvailable defaulting to true when not provided', async () => {
      const dataWithoutAvailable = {
        name: 'New Dish',
        description: 'A delicious new dish',
        price: 15.99,
        category: Category.NOODLES,
        image: '/images/dishes/new-dish.jpg',
      };
      const createdDish = {
        id: 'new-dish-id',
        ...dataWithoutAvailable,
        isAvailable: true,
        createdAt: new Date('2025-01-01'),
        updatedAt: new Date('2025-01-01'),
      };
      (mockPrisma.dish.create as Mock).mockResolvedValue(createdDish);

      const result = await menuService.createDish(dataWithoutAvailable);

      expect(result).toEqual(createdDish);
    });
  });

  describe('updateDish', () => {
    const updateData = {
      name: 'Updated Dish Name',
      price: 18.99,
    };

    it('should update an existing dish', async () => {
      const updatedDish = {
        ...mockDishes[0],
        ...updateData,
        updatedAt: new Date('2025-01-02'),
      };
      (mockPrisma.dish.update as Mock).mockResolvedValue(updatedDish);

      const result = await menuService.updateDish('dish-1', updateData);

      expect(result).toEqual(updatedDish);
      expect(mockPrisma.dish.update).toHaveBeenCalledWith({
        where: { id: 'dish-1' },
        data: updateData,
      });
    });

    it('should throw error when dish not found', async () => {
      (mockPrisma.dish.update as Mock).mockRejectedValue(
        new Error('Record to update not found')
      );

      await expect(menuService.updateDish('non-existent', updateData)).rejects.toThrow();
    });
  });

  describe('deleteDish', () => {
    it('should soft delete an existing dish', async () => {
      const softDeletedDish = { ...mockDishes[0], isDeleted: true };
      (mockPrisma.dish.update as Mock).mockResolvedValue(softDeletedDish);

      const result = await menuService.deleteDish('dish-1');

      expect(result).toEqual(softDeletedDish);
      expect(mockPrisma.dish.update).toHaveBeenCalledWith({
        where: { id: 'dish-1' },
        data: { isDeleted: true },
      });
    });

    it('should throw error when dish not found', async () => {
      (mockPrisma.dish.update as Mock).mockRejectedValue(
        new Error('Record to update not found')
      );

      await expect(menuService.deleteDish('non-existent')).rejects.toThrow();
    });
  });

  describe('toggleAvailability', () => {
    it('should toggle dish availability to false', async () => {
      const updatedDish = {
        ...mockDishes[0],
        isAvailable: false,
        updatedAt: new Date('2025-01-02'),
      };
      (mockPrisma.dish.update as Mock).mockResolvedValue(updatedDish);

      const result = await menuService.toggleAvailability('dish-1', false);

      expect(result).toEqual(updatedDish);
      expect(mockPrisma.dish.update).toHaveBeenCalledWith({
        where: { id: 'dish-1' },
        data: { isAvailable: false },
      });
    });

    it('should toggle dish availability to true', async () => {
      const updatedDish = {
        ...mockDishes[1],
        isAvailable: true,
        updatedAt: new Date('2025-01-02'),
      };
      (mockPrisma.dish.update as Mock).mockResolvedValue(updatedDish);

      const result = await menuService.toggleAvailability('dish-2', true);

      expect(result).toEqual(updatedDish);
      expect(mockPrisma.dish.update).toHaveBeenCalledWith({
        where: { id: 'dish-2' },
        data: { isAvailable: true },
      });
    });
  });

});
