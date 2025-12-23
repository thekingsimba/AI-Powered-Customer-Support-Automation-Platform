/**
 * Authentication Controller
 * Handles HTTP requests for authentication endpoints
 */

import { Request, Response } from 'express';
import authService from '../services/auth/auth.service';
import { ApiResponse } from '../utils/response';
import { asyncHandler } from '../middleware/async-handler';
import logger from '../utils/logger';

export class AuthController {
  /**
   * Register new user
   * POST /api/v1/auth/register
   */
  register = asyncHandler(async (req: Request, res: Response) => {
    const { email, password, firstName, lastName, role } = req.body;

    const result = await authService.register({
      email,
      password,
      firstName,
      lastName,
      role,
    });

    logger.info('User registered', { userId: result.user.id, email });

    return ApiResponse.created(
      res,
      {
        user: result.user.toJSON(),
        accessToken: result.accessToken,
        refreshToken: result.refreshToken,
      },
      'Registration successful'
    );
  });

  /**
   * Login user
   * POST /api/v1/auth/login
   */
  login = asyncHandler(async (req: Request, res: Response) => {
    const { email, password } = req.body;

    const result = await authService.login(email, password);

    logger.info('User logged in', { userId: result.user.id, email });

    return ApiResponse.success(
      res,
      {
        user: result.user.toJSON(),
        accessToken: result.accessToken,
        refreshToken: result.refreshToken,
      },
      'Login successful'
    );
  });

  /**
   * Refresh access token
   * POST /api/v1/auth/refresh
   */
  refreshToken = asyncHandler(async (req: Request, res: Response) => {
    const { refreshToken } = req.body;

    const result = await authService.refreshAccessToken(refreshToken);

    return ApiResponse.success(res, result, 'Token refreshed');
  });

  /**
   * Logout user
   * POST /api/v1/auth/logout
   */
  logout = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;

    await authService.logout(userId);

    logger.info('User logged out', { userId });

    return ApiResponse.success(res, null, 'Logout successful');
  });

  /**
   * Get current user
   * GET /api/v1/auth/me
   */
  getCurrentUser = asyncHandler(async (req: Request, res: Response) => {
    const user = req.user!;

    return ApiResponse.success(res, user.toJSON(), 'User retrieved');
  });

  /**
   * Change password
   * POST /api/v1/auth/change-password
   */
  changePassword = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId!;
    const { currentPassword, newPassword } = req.body;

    await authService.changePassword(userId, currentPassword, newPassword);

    logger.info('Password changed', { userId });

    return ApiResponse.success(res, null, 'Password changed successfully');
  });

  /**
   * Request password reset
   * POST /api/v1/auth/forgot-password
   */
  forgotPassword = asyncHandler(async (req: Request, res: Response) => {
    const { email } = req.body;

    await authService.requestPasswordReset(email);

    return ApiResponse.success(
      res,
      null,
      'If the email exists, a reset link will be sent'
    );
  });

  /**
   * Reset password
   * POST /api/v1/auth/reset-password
   */
  resetPassword = asyncHandler(async (req: Request, res: Response) => {
    const { token, newPassword } = req.body;

    await authService.resetPassword(token, newPassword);

    logger.info('Password reset completed');

    return ApiResponse.success(res, null, 'Password reset successful');
  });
}

export default new AuthController();

