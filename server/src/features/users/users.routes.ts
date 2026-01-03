import { Router } from 'express';
import { usersController } from './users.controller';
import { authMiddleware } from '../../middleware/auth.middleware';

const router = Router();

// All user routes require authentication
router.use(authMiddleware);

// GET /api/users/profile - Get current user's profile
router.get('/profile', (req, res) => usersController.getProfile(req, res));

// PATCH /api/users/profile - Update current user's profile
router.patch('/profile', (req, res) => usersController.updateProfile(req, res));

export default router;
