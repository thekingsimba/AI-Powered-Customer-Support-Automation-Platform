/**
 * Authentication Tests
 * Unit tests for authentication service
 */

import authService from '../services/auth/auth.service';
import { User } from '../models';
import { UserRole } from '../types';
import { AuthenticationError, ConflictError } from '../utils/errors';

// Mock User model
jest.mock('../models', () => ({
  User: {
    findOne: jest.fn(),
    findByPk: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
  },
}));

describe('AuthService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('register', () => {
    it('should register a new user successfully', async () => {
      const mockUser = {
        id: 'test-user-id',
        email: 'test@example.com',
        first_name: 'Test',
        last_name: 'User',
        role: UserRole.CUSTOMER,
        toJSON: jest.fn().mockReturnValue({ id: 'test-user-id' }),
      };

      (User.findOne as jest.Mock).mockResolvedValue(null);
      (User.create as jest.Mock).mockResolvedValue(mockUser);

      const result = await authService.register({
        email: 'test@example.com',
        password: 'Password123!',
        firstName: 'Test',
        lastName: 'User',
      });

      expect(result.user).toBeDefined();
      expect(result.accessToken).toBeDefined();
      expect(result.refreshToken).toBeDefined();
    });

    it('should throw ConflictError if user already exists', async () => {
      (User.findOne as jest.Mock).mockResolvedValue({ id: 'existing-user' });

      await expect(
        authService.register({
          email: 'existing@example.com',
          password: 'Password123!',
          firstName: 'Test',
          lastName: 'User',
        })
      ).rejects.toThrow(ConflictError);
    });
  });

  describe('login', () => {
    it('should login user with valid credentials', async () => {
      const mockUser = {
        id: 'test-user-id',
        email: 'test@example.com',
        password_hash: '$2b$10$mockHashedPassword',
        role: UserRole.CUSTOMER,
        is_active: true,
        update: jest.fn(),
        toJSON: jest.fn().mockReturnValue({ id: 'test-user-id' }),
      };

      (User.findOne as jest.Mock).mockResolvedValue(mockUser);

      // Mock bcrypt.compare to return true
      const bcrypt = require('bcrypt');
      bcrypt.compare = jest.fn().mockResolvedValue(true);

      const result = await authService.login('test@example.com', 'Password123!');

      expect(result.user).toBeDefined();
      expect(result.accessToken).toBeDefined();
      expect(result.refreshToken).toBeDefined();
    });

    it('should throw AuthenticationError with invalid credentials', async () => {
      (User.findOne as jest.Mock).mockResolvedValue(null);

      await expect(
        authService.login('invalid@example.com', 'wrongpassword')
      ).rejects.toThrow(AuthenticationError);
    });
  });

  describe('verifyToken', () => {
    it('should verify valid token', () => {
      const mockUser = {
        id: 'test-user-id',
        email: 'test@example.com',
        role: UserRole.CUSTOMER,
      };

      const jwt = require('jsonwebtoken');
      const token = jwt.sign(mockUser, 'test-secret');

      // Mock config
      const config = require('../config').default;
      config.jwt.secret = 'test-secret';

      const decoded = authService.verifyToken(token);

      expect(decoded.id).toBe(mockUser.id);
    });

    it('should throw AuthenticationError for invalid token', () => {
      expect(() => authService.verifyToken('invalid-token')).toThrow(
        AuthenticationError
      );
    });
  });
});

