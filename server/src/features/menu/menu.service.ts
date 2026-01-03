import prisma from '../../lib/prisma';
import type { Dish, Category } from '@prisma/client';

export interface GetDishesOptions {
  category?: Category;
}

export interface CreateDishData {
  name: string;
  description: string;
  price: number;
  category: Category;
  image: string;
  isAvailable?: boolean;
}

export interface UpdateDishData {
  name?: string;
  description?: string;
  price?: number;
  category?: Category;
  image?: string;
  isAvailable?: boolean;
}

export class MenuService {
  async getAllDishes(options?: GetDishesOptions): Promise<Dish[]> {
    // Only fetch dishes that haven't been soft-deleted
    const where: any = {
      isDeleted: false
    };

    if (options?.category) {
      where.category = options.category;
    }

    return prisma.dish.findMany({
      where,
      orderBy: { name: 'asc' },
    });
  }

  async getDishById(id: string): Promise<Dish | null> {
    const dish = await prisma.dish.findUnique({
      where: { id },
    });

    // If dish has been soft-deleted, treat as not found
    if (dish?.isDeleted) {
      return null;
    }

    return dish;
  }

  async createDish(data: CreateDishData): Promise<Dish> {
    return prisma.dish.create({
      data,
    });
  }

  async updateDish(id: string, data: UpdateDishData): Promise<Dish> {
    return prisma.dish.update({
      where: { id },
      data,
    });
  }

  async deleteDish(id: string): Promise<Dish> {
    // SOFT DELETE: Don't remove from DB, just mark as deleted.
    // Data is preserved for displaying in historical order records.
    return prisma.dish.update({
      where: { id },
      data: { isDeleted: true },
    });
  }

  async toggleAvailability(id: string, isAvailable: boolean): Promise<Dish> {
    return prisma.dish.update({
      where: { id },
      data: { isAvailable },
    });
  }
}

export const menuService = new MenuService();