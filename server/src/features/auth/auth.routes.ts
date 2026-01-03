import { Router } from 'express';
import { authController } from './auth.controller';

const router = Router();

// POST /api/auth/register - Register a new customer
router.post('/register', (req, res) => authController.register(req, res));

// POST /api/auth/login - Login user
router.post('/login', (req, res) => authController.login(req, res));

// GET /api/auth/me - Get current authenticated user
router.get('/me', (req, res) => authController.me(req, res));

export default router;
