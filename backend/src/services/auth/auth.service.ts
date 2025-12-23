/**
 * Authentication Service
 * Handles user authentication, registration, and token management
 */

import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { User } from '../../models';
import config from '../../config';
import { IJwtPayload, UserRole } from '../../types';
import {
  AuthenticationError,
  ValidationError,
  ConflictError,
  NotFoundError,
} from '../../utils/errors';
import { generateUUID, generateRandomString } from '../../utils/helpers';
import logger from '../../utils/logger';

export class AuthService {
  private readonly SALT_ROUNDS = 10;
  private readonly TOKEN_EXPIRY = config.jwt.expiresIn;
  private readonly REFRESH_TOKEN_EXPIRY = config.jwt.refreshExpiresIn;

  /**
   * Register a new user
   */
  async register(data: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    role?: UserRole;
  }): Promise<{ user: User; accessToken: string; refreshToken: string }> {
    try {
      // Check if user already exists
      const existingUser = await User.findOne({ where: { email: data.email } });
      if (existingUser) {
        throw new ConflictError('User with this email already exists');
      }

      // Hash password
      const passwordHash = await bcrypt.hash(data.password, this.SALT_ROUNDS);

      // Create user
      const user = await User.create({
        id: generateUUID(),
        email: data.email,
        password_hash: passwordHash,
        first_name: data.firstName,
        last_name: data.lastName,
        role: data.role || UserRole.CUSTOMER,
        is_active: true,
      });

      // Generate tokens
      const { accessToken, refreshToken } = await this.generateTokens(user);

      // Save refresh token
      await this.saveRefreshToken(user.id, refreshToken);

      logger.info('User registered successfully', { userId: user.id, email: user.email });

      return { user, accessToken, refreshToken };
    } catch (error) {
      logger.error('Registration failed', { error, email: data.email });
      throw error;
    }
  }

  /**
   * Login user
   */
  async login(
    email: string,
    password: string
  ): Promise<{ user: User; accessToken: string; refreshToken: string }> {
    try {
      // Find user
      const user = await User.findOne({ where: { email } });
      if (!user) {
        throw new AuthenticationError('Invalid email or password');
      }

      // Check if user is active
      if (!user.is_active) {
        throw new AuthenticationError('Account is deactivated');
      }

      // Verify password
      const isPasswordValid = await bcrypt.compare(password, user.password_hash);
      if (!isPasswordValid) {
        throw new AuthenticationError('Invalid email or password');
      }

      // Generate tokens
      const { accessToken, refreshToken } = await this.generateTokens(user);

      // Save refresh token and update last login
      await this.saveRefreshToken(user.id, refreshToken);
      await user.update({ last_login_at: new Date() });

      logger.info('User logged in successfully', { userId: user.id, email: user.email });

      return { user, accessToken, refreshToken };
    } catch (error) {
      logger.error('Login failed', { error, email });
      throw error;
    }
  }

  /**
   * Refresh access token
   */
  async refreshAccessToken(refreshToken: string): Promise<{ accessToken: string }> {
    try {
      // Verify refresh token
      const decoded = jwt.verify(refreshToken, config.jwt.refreshSecret) as IJwtPayload;

      // Find user
      const user = await User.findByPk(decoded.userId);
      if (!user || !user.is_active) {
        throw new AuthenticationError('Invalid refresh token');
      }

      // Verify stored refresh token
      if (user.refresh_token !== refreshToken) {
        throw new AuthenticationError('Invalid refresh token');
      }

      // Check if refresh token is expired
      if (user.refresh_token_expires_at && user.refresh_token_expires_at < new Date()) {
        throw new AuthenticationError('Refresh token expired');
      }

      // Generate new access token
      const accessToken = this.generateAccessToken(user);

      logger.info('Access token refreshed', { userId: user.id });

      return { accessToken };
    } catch (error) {
      logger.error('Token refresh failed', { error });
      throw new AuthenticationError('Invalid or expired refresh token');
    }
  }

  /**
   * Logout user
   */
  async logout(userId: string): Promise<void> {
    try {
      await User.update(
        {
          refresh_token: null,
          refresh_token_expires_at: null,
        },
        { where: { id: userId } }
      );

      logger.info('User logged out', { userId });
    } catch (error) {
      logger.error('Logout failed', { error, userId });
      throw error;
    }
  }

  /**
   * Change password
   */
  async changePassword(
    userId: string,
    currentPassword: string,
    newPassword: string
  ): Promise<void> {
    try {
      const user = await User.findByPk(userId);
      if (!user) {
        throw new NotFoundError('User');
      }

      // Verify current password
      const isPasswordValid = await bcrypt.compare(currentPassword, user.password_hash);
      if (!isPasswordValid) {
        throw new AuthenticationError('Current password is incorrect');
      }

      // Hash new password
      const newPasswordHash = await bcrypt.hash(newPassword, this.SALT_ROUNDS);

      // Update password
      await user.update({ password_hash: newPasswordHash });

      logger.info('Password changed successfully', { userId });
    } catch (error) {
      logger.error('Password change failed', { error, userId });
      throw error;
    }
  }

  /**
   * Request password reset
   */
  async requestPasswordReset(email: string): Promise<string> {
    try {
      const user = await User.findOne({ where: { email } });
      if (!user) {
        // Don't reveal if user exists
        logger.warn('Password reset requested for non-existent email', { email });
        return 'If the email exists, a reset link will be sent';
      }

      // Generate reset token
      const resetToken = generateRandomString(32);
      const resetTokenExpiry = new Date(Date.now() + 3600000); // 1 hour

      // Save reset token
      await user.update({
        password_reset_token: resetToken,
        password_reset_expires_at: resetTokenExpiry,
      });

      logger.info('Password reset token generated', { userId: user.id });

      // TODO: Send email with reset link
      // await emailService.sendPasswordResetEmail(user.email, resetToken);

      return resetToken; // In production, don't return this
    } catch (error) {
      logger.error('Password reset request failed', { error, email });
      throw error;
    }
  }

  /**
   * Reset password with token
   */
  async resetPassword(token: string, newPassword: string): Promise<void> {
    try {
      const user = await User.findOne({
        where: { password_reset_token: token },
      });

      if (!user) {
        throw new AuthenticationError('Invalid or expired reset token');
      }

      // Check if token is expired
      if (
        !user.password_reset_expires_at ||
        user.password_reset_expires_at < new Date()
      ) {
        throw new AuthenticationError('Reset token has expired');
      }

      // Hash new password
      const passwordHash = await bcrypt.hash(newPassword, this.SALT_ROUNDS);

      // Update password and clear reset token
      await user.update({
        password_hash: passwordHash,
        password_reset_token: null,
        password_reset_expires_at: null,
      });

      logger.info('Password reset successfully', { userId: user.id });
    } catch (error) {
      logger.error('Password reset failed', { error });
      throw error;
    }
  }

  /**
   * Verify JWT token
   */
  verifyToken(token: string): IJwtPayload {
    try {
      return jwt.verify(token, config.jwt.secret) as IJwtPayload;
    } catch (error) {
      throw new AuthenticationError('Invalid or expired token');
    }
  }

  /**
   * Generate access and refresh tokens
   */
  private async generateTokens(
    user: User
  ): Promise<{ accessToken: string; refreshToken: string }> {
    const accessToken = this.generateAccessToken(user);
    const refreshToken = this.generateRefreshToken(user);

    return { accessToken, refreshToken };
  }

  /**
   * Generate access token
   */
  private generateAccessToken(user: User): string {
    const payload: Omit<IJwtPayload, 'iat' | 'exp'> = {
      userId: user.id,
      email: user.email,
      role: user.role,
    };

    return jwt.sign(payload, config.jwt.secret, {
      expiresIn: this.TOKEN_EXPIRY,
    });
  }

  /**
   * Generate refresh token
   */
  private generateRefreshToken(user: User): string {
    const payload: Omit<IJwtPayload, 'iat' | 'exp'> = {
      userId: user.id,
      email: user.email,
      role: user.role,
    };

    return jwt.sign(payload, config.jwt.refreshSecret, {
      expiresIn: this.REFRESH_TOKEN_EXPIRY,
    });
  }

  /**
   * Save refresh token to database
   */
  private async saveRefreshToken(userId: string, refreshToken: string): Promise<void> {
    const expiresAt = new Date();
    const expiryDays = parseInt(this.REFRESH_TOKEN_EXPIRY.replace('d', ''));
    expiresAt.setDate(expiresAt.getDate() + expiryDays);

    await User.update(
      {
        refresh_token: refreshToken,
        refresh_token_expires_at: expiresAt,
      },
      { where: { id: userId } }
    );
  }
}

export default new AuthService();

