import type { Request, Response } from "express";
import { z } from "zod";
import { Category } from "@prisma/client";
import { menuService } from "./menu.service";

// Validation schema for query parameters
const getDishesQuerySchema = z.object({
  category: z
    .enum([
      Category.NOODLES,
      Category.RICE,
      Category.APPETIZERS,
      Category.SOUPS,
      Category.DESSERTS,
      Category.DRINKS,
    ])
    .optional(),
});

// UUID validation schema
const uuidSchema = z.string().uuid();

export class MenuController {
  async getDishes(req: Request, res: Response): Promise<void> {
    try {
      const queryResult = getDishesQuerySchema.safeParse(req.query);

      if (!queryResult.success) {
        res.status(400).json({
          error: "ValidationError",
          message: `Invalid category. Must be one of: ${Object.values(
            Category
          ).join(", ")}`,
          status: 400,
        });
        return;
      }

      const { category } = queryResult.data;
      const dishes = await menuService.getAllDishes({ category });

      res.json(dishes);
    } catch (error) {
      console.error("Error fetching dishes:", error);
      res.status(500).json({
        error: "InternalServerError",
        message: "Failed to fetch dishes",
        status: 500,
      });
    }
  }

  async getDishById(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;

      // Validate UUID format
      const uuidResult = uuidSchema.safeParse(id);
      if (!uuidResult.success) {
        res.status(400).json({
          error: "ValidationError",
          message: "Invalid dish ID format. Must be a valid UUID.",
          status: 400,
        });
        return;
      }

      const dish = await menuService.getDishById(id);

      if (!dish) {
        res.status(404).json({
          error: "NotFound",
          message: "Dish not found",
          status: 404,
        });
        return;
      }

      res.json(dish);
    } catch (error) {
      console.error("Error fetching dish:", error);
      res.status(500).json({
        error: "InternalServerError",
        message: "Failed to fetch dish",
        status: 500,
      });
    }
  }
}

export const menuController = new MenuController();
