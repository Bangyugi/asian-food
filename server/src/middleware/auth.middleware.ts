import { Request, Response, NextFunction } from 'express';
import { authService } from '../features/auth';
import prisma from '../lib/prisma';

// Extend Express Request to include user info
declare global {
  namespace Express {
    interface Request {
      userId?: string;
      userRole?: 'CUSTOMER' | 'ADMIN';
    }
  }
}

/**
 * Required authentication middleware.
 * Returns 401 if no valid token is provided.
 * Sets req.userId and req.userRole on success.
 *
 * Note: Fetches user role from database on each request for authorization checks.
 * This adds ~1 DB query per authenticated request. Consider caching role in JWT
 * for high-traffic endpoints if this becomes a bottleneck.
 */
export async function authMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({
        success: false,
        error: 'Authentication required',
      });
      return;
    }

    const token = authHeader.split(' ')[1];
    const payload = authService.verifyToken(token);

    if (!payload) {
      res.status(401).json({
        success: false,
        error: 'Invalid or expired token',
      });
      return;
    }

    // Fetch user role from database
    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: { role: true },
    });

    if (!user) {
      res.status(401).json({
        success: false,
        error: 'User not found',
      });
      return;
    }

    // Attach user ID and role to request
    req.userId = payload.userId;
    req.userRole = user.role as 'CUSTOMER' | 'ADMIN';
    next();
  } catch (error) {
    console.error('Auth middleware error:', error);
    res.status(500).json({
      success: false,
      error: 'Authentication error',
    });
  }
}

/**
 * Optional authentication middleware.
 * Does NOT return 401 if no token is provided - allows unauthenticated access.
 * If a valid token IS provided, sets req.userId and req.userRole.
 * Use this for endpoints that behave differently for authenticated vs guest users.
 */
export async function optionalAuthMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;

    // No auth header - continue without setting userId (guest access)
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      next();
      return;
    }

    const token = authHeader.split(' ')[1];
    const payload = authService.verifyToken(token);

    // Invalid token - continue without setting userId (treat as guest)
    if (!payload) {
      next();
      return;
    }

    // Fetch user role from database
    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: { role: true },
    });

    // User not found - continue without setting userId
    if (!user) {
      next();
      return;
    }

    // Attach user ID and role to request
    req.userId = payload.userId;
    req.userRole = user.role as 'CUSTOMER' | 'ADMIN';
    next();
  } catch (error) {
    // On error, continue as guest rather than failing
    console.error('Optional auth middleware error:', error);
    next();
  }
}
