import { describe, it, expect, beforeEach, vi, type Mock } from 'vitest';
import request from 'supertest';
import app from '../../app';

// Mock Prisma
vi.mock('../../lib/prisma', () => ({
  default: {
    user: {
      findUnique: vi.fn(),
      create: vi.fn(),
    },
  },
}));

import prisma from '../../lib/prisma';

const mockPrisma = vi.mocked(prisma);

describe('Auth Controller', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('POST /api/auth/register', () => {
    const validUserData = {
      email: 'test@example.com',
      password: 'Password123',
      name: 'Test User',
      phone: '1234567890',
    };

    it('should register a new user successfully', async () => {
      const mockUser = {
        id: 'user-123',
        email: validUserData.email,
        password: 'hashed-password',
        name: validUserData.name,
        phone: validUserData.phone,
        role: 'CUSTOMER',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      (mockPrisma.user.findUnique as Mock).mockResolvedValue(null);
      (mockPrisma.user.create as Mock).mockResolvedValue(mockUser);

      const response = await request(app)
        .post('/api/auth/register')
        .send(validUserData);

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data.user.email).toBe(validUserData.email);
      expect(response.body.data.user.name).toBe(validUserData.name);
      expect(response.body.data.user.role).toBe('CUSTOMER');
      expect(response.body.data.token).toBeDefined();
      // Password should not be in response
      expect(response.body.data.user.password).toBeUndefined();
    });

    it('should return 400 for invalid email', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({
          ...validUserData,
          email: 'invalid-email',
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Validation failed');
    });

    it('should return 400 for short password', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({
          ...validUserData,
          password: 'short',
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.details.password).toBeDefined();
    });

    it('should return 400 for password without number', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({
          ...validUserData,
          password: 'PasswordOnly',
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });

    it('should return 409 for duplicate email', async () => {
      const existingUser = {
        id: 'existing-user',
        email: validUserData.email,
        password: 'hashed',
        name: 'Existing',
        phone: null,
        role: 'CUSTOMER' as const,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      (mockPrisma.user.findUnique as Mock).mockResolvedValue(existingUser);

      const response = await request(app)
        .post('/api/auth/register')
        .send(validUserData);

      expect(response.status).toBe(409);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('User with this email already exists');
    });

    it('should return 400 for missing required fields', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({
          email: 'test@example.com',
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });

    it('should not store password in plain text', async () => {
      const mockUser = {
        id: 'user-123',
        email: validUserData.email,
        password: 'hashed-password-not-plain',
        name: validUserData.name,
        phone: validUserData.phone,
        role: 'CUSTOMER',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      (mockPrisma.user.findUnique as Mock).mockResolvedValue(null);
      (mockPrisma.user.create as Mock).mockResolvedValue(mockUser);

      await request(app)
        .post('/api/auth/register')
        .send(validUserData);

      // Verify that the password passed to create was hashed (not the plain password)
      expect(mockPrisma.user.create).toHaveBeenCalled();
      const createCall = (mockPrisma.user.create as Mock).mock.calls[0][0];
      expect(createCall.data.password).not.toBe(validUserData.password);
      // bcrypt hashes start with $2a$ or $2b$
      expect(createCall.data.password).toMatch(/^\$2[ab]\$/);
    });
  });

  describe('POST /api/auth/login', () => {
    const loginCredentials = {
      email: 'test@example.com',
      password: 'Password123',
    };

    it('should login successfully with valid credentials', async () => {
      // bcrypt hash of 'Password123' with 10 rounds
      const bcrypt = await import('bcryptjs');
      const hashedPassword = await bcrypt.hash(loginCredentials.password, 10);

      const mockUser = {
        id: 'user-123',
        email: loginCredentials.email,
        password: hashedPassword,
        name: 'Test User',
        phone: '1234567890',
        role: 'CUSTOMER' as const,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      (mockPrisma.user.findUnique as Mock).mockResolvedValue(mockUser);

      const response = await request(app)
        .post('/api/auth/login')
        .send(loginCredentials);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.user.email).toBe(loginCredentials.email);
      expect(response.body.data.token).toBeDefined();
      expect(response.body.data.user.password).toBeUndefined();
    });

    it('should return 401 for invalid email', async () => {
      (mockPrisma.user.findUnique as Mock).mockResolvedValue(null);

      const response = await request(app)
        .post('/api/auth/login')
        .send(loginCredentials);

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Invalid email or password');
    });

    it('should return 401 for invalid password', async () => {
      const bcrypt = await import('bcryptjs');
      const hashedPassword = await bcrypt.hash('DifferentPassword123', 10);

      const mockUser = {
        id: 'user-123',
        email: loginCredentials.email,
        password: hashedPassword,
        name: 'Test User',
        phone: null,
        role: 'CUSTOMER' as const,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      (mockPrisma.user.findUnique as Mock).mockResolvedValue(mockUser);

      const response = await request(app)
        .post('/api/auth/login')
        .send(loginCredentials);

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Invalid email or password');
    });

    it('should return 400 for missing email', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({ password: 'Password123' });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });

    it('should return 400 for missing password', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({ email: 'test@example.com' });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
    });

    it('should include user role in response for role-based routing', async () => {
      const bcrypt = await import('bcryptjs');
      const hashedPassword = await bcrypt.hash(loginCredentials.password, 10);

      const mockAdminUser = {
        id: 'admin-123',
        email: 'admin@example.com',
        password: hashedPassword,
        name: 'Admin User',
        phone: null,
        role: 'ADMIN' as const,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      (mockPrisma.user.findUnique as Mock).mockResolvedValue(mockAdminUser);

      const response = await request(app)
        .post('/api/auth/login')
        .send({ email: 'admin@example.com', password: loginCredentials.password });

      expect(response.status).toBe(200);
      expect(response.body.data.user.role).toBe('ADMIN');
    });
  });

  describe('GET /api/auth/me', () => {
    it('should return 401 without auth token', async () => {
      const response = await request(app).get('/api/auth/me');

      expect(response.status).toBe(401);
      expect(response.body.error).toBe('No token provided');
    });

    it('should return 401 with invalid token', async () => {
      const response = await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer invalid-token');

      expect(response.status).toBe(401);
      expect(response.body.error).toBe('Invalid or expired token');
    });
  });
});
