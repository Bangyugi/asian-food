import { Request, Response } from 'express';
import { z } from 'zod';
import { usersService } from './users.service';

// Zod schema for profile update validation
export const updateProfileSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100, 'Name is too long').optional(),
  phone: z.string().optional().nullable(),
});

export type UpdateProfileDto = z.infer<typeof updateProfileSchema>;

export class UsersController {
  async getProfile(req: Request, res: Response): Promise<void> {
    try {
      const userId = req.userId;

      if (!userId) {
        res.status(401).json({
          success: false,
          error: 'User not authenticated',
        });
        return;
      }

      const user = await usersService.findById(userId);

      if (!user) {
        res.status(404).json({
          success: false,
          error: 'User not found',
        });
        return;
      }

      res.status(200).json({
        success: true,
        data: { user },
      });
    } catch (error) {
      console.error('Get profile error:', error);
      res.status(500).json({
        success: false,
        error: 'Internal server error',
      });
    }
  }

  async updateProfile(req: Request, res: Response): Promise<void> {
    try {
      const userId = req.userId;

      if (!userId) {
        res.status(401).json({
          success: false,
          error: 'User not authenticated',
        });
        return;
      }

      // Validate input with Zod
      const validationResult = updateProfileSchema.safeParse(req.body);

      if (!validationResult.success) {
        res.status(400).json({
          success: false,
          error: 'Validation failed',
          details: validationResult.error.flatten().fieldErrors,
        });
        return;
      }

      const { name, phone } = validationResult.data;

      // Update profile
      const user = await usersService.updateProfile(userId, {
        name,
        phone: phone ?? undefined,
      });

      res.status(200).json({
        success: true,
        data: { user },
        message: 'Profile updated successfully',
      });
    } catch (error) {
      console.error('Update profile error:', error);
      res.status(500).json({
        success: false,
        error: 'Internal server error',
      });
    }
  }
}

export const usersController = new UsersController();
