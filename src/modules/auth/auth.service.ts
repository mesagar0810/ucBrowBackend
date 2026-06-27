import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { UserRepository } from '../user/repositories/user.repository';
import { RefreshTokenRepository } from './repositories/refresh-token.repository';
import { User, UserStatus } from '../user/entities/user.entity';
import { RefreshToken } from './entities/refresh-token.entity';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { AuthResponseDto } from './dto/auth-response.dto';
import { JwtPayload } from './strategies/jwt.strategy';
import { EntityManager } from '@mikro-orm/core';
import { AppConfigService } from '../app-config/app-config.service';
import {
  UnauthorizedException,
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '../../common/exceptions/api.exception';
import { ErrorCode } from '../../common/constants/error-codes.constant';

@Injectable()
export class AuthService {
  private readonly SALT_ROUNDS = 12;
  private readonly ACCESS_TOKEN_EXPIRY = '120d'; // 120 days
  private readonly REFRESH_TOKEN_EXPIRY = '120d'; // 120 days

  constructor(
    private readonly userRepository: UserRepository,
    private readonly refreshTokenRepository: RefreshTokenRepository,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly em: EntityManager,
    private readonly appConfigService: AppConfigService,
  ) {}

  /**
   * Register a new user
   */
  async register(
    registerDto: RegisterDto,
    userAgent?: string,
    ipAddress?: string,
  ): Promise<AuthResponseDto> {
    const normalizedUsername = registerDto.username.trim();
    const normalizedEmail = registerDto.email?.trim();

    if (normalizedEmail) {
      // Check if email exists
      const emailExists = await this.userRepository.emailExists(
        normalizedEmail,
      );
      if (emailExists) {
        throw new ConflictException(
          'Email already exists',
          ErrorCode.EMAIL_TAKEN,
        );
      }
    }

    // Check if username exists
    const usernameExists = await this.userRepository.usernameExists(
      normalizedUsername,
    );
    if (usernameExists) {
      throw new ConflictException(
        'Username already exists',
        ErrorCode.USERNAME_TAKEN,
      );
    }

    try {
      // Decrypt password from frontend
      const decryptedPassword = this.appConfigService.decryptPassword(
        registerDto.password,
      );

      // Hash password
      const hashedPassword = await this.hashPassword(decryptedPassword);

      // Create user
      const user = new User(
        normalizedUsername,
        normalizedEmail,
        registerDto.firstName,
        registerDto.lastName,
        hashedPassword,
      );

      await this.em.persistAndFlush(user);

      // Generate tokens
      return this.generateAuthResponse(user, userAgent, ipAddress);
    } catch (error) {
      // If it's a BadRequestException (decryption failed), re-throw it
      if (error instanceof BadRequestException) {
        throw error;
      }
      // Otherwise, re-throw as-is
      throw error;
    }
  }

  /**
   * Login user
   */
  async login(
    loginDto: LoginDto,
    userAgent?: string,
    ipAddress?: string,
  ): Promise<AuthResponseDto> {
    const loginIdentifier = (loginDto.email ?? loginDto.username)?.trim();
    if (!loginIdentifier) {
      throw new UnauthorizedException(
        'Invalid credentials',
        ErrorCode.INVALID_CREDENTIALS,
      );
    }

    const user = await this.validateUser(loginIdentifier, loginDto.password);

    if (!user) {
      throw new UnauthorizedException(
        'Invalid credentials',
        ErrorCode.INVALID_CREDENTIALS,
      );
    }

    // Update last login
    await this.userRepository.updateLastLogin(user);

    // Generate tokens
    return this.generateAuthResponse(user, userAgent, ipAddress);
  }

  /**
   * Validate user credentials
   */
  async validateUser(identifier: string, password: string): Promise<User | null> {
    const normalizedIdentifier = identifier.trim();
    const users = await this.userRepository.find({
      deletedAt: null,
      $or: [
        { username: { $ilike: normalizedIdentifier } },
        { email: { $ilike: normalizedIdentifier } },
      ],
    });

    if (users.length === 0) {
      return null;
    }

    users.sort((a, b) => {
      const aScore = a.username.toLowerCase() === normalizedIdentifier.toLowerCase() ? 0 : 1;
      const bScore = b.username.toLowerCase() === normalizedIdentifier.toLowerCase() ? 0 : 1;
      return aScore - bScore;
    });

    let matchedUser: User | null = null;
    for (const user of users) {
      // Check if user is active
      if (user.status !== UserStatus.ACTIVE) {
        continue;
      }

      try {
        // Decrypt password from frontend
        const decryptedPassword = this.appConfigService.decryptPassword(password);

        // Verify password
        const isPasswordValid = await this.verifyPassword(
          decryptedPassword,
          user.password,
        );

        if (isPasswordValid) {
          matchedUser = user;
          break;
        }
      } catch (error) {
        if (error instanceof BadRequestException) {
          throw error;
        }
        return null;
      }
    }

    if (!matchedUser) {
      const hasInactiveMatch = users.some(
        (user) => user.status !== UserStatus.ACTIVE,
      );
      if (hasInactiveMatch) {
        throw new UnauthorizedException(
          'Account is not active',
          ErrorCode.ACCOUNT_DISABLED,
        );
      }

      return null;
    }

    return matchedUser;
  }

  /**
   * Refresh access token
   */
  async refreshAccessToken(
    refreshToken: string,
    userAgent?: string,
    ipAddress?: string,
  ): Promise<AuthResponseDto> {
    // Find and validate refresh token
    const tokenEntity =
      await this.refreshTokenRepository.findValidToken(refreshToken);

    if (!tokenEntity || !tokenEntity.isValid()) {
      throw new UnauthorizedException(
        'Invalid or expired refresh token',
        ErrorCode.TOKEN_EXPIRED,
      );
    }

    // Revoke old refresh token
    await this.refreshTokenRepository.revokeToken(refreshToken);

    // Generate new tokens
    return this.generateAuthResponse(tokenEntity.user, userAgent, ipAddress);
  }

  /**
   * Logout user (revoke refresh token)
   */
  async logout(refreshToken: string): Promise<void> {
    await this.refreshTokenRepository.revokeToken(refreshToken);
  }

  /**
   * Logout from all devices (revoke all refresh tokens)
   */
  async logoutAll(user: User): Promise<void> {
    await this.refreshTokenRepository.revokeAllUserTokens(user);
  }

  /**
   * Generate authentication response with tokens
   */
  private async generateAuthResponse(
    user: User,
    userAgent?: string,
    ipAddress?: string,
  ): Promise<AuthResponseDto> {
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      username: user.username,
    };

    // Generate access token
    const accessToken = this.jwtService.sign(payload, {
      secret: this.configService.get<string>('JWT_ACCESS_SECRET'),
      expiresIn: this.ACCESS_TOKEN_EXPIRY,
    });

    // Generate refresh token
    const refreshToken = this.jwtService.sign(payload, {
      secret: this.configService.get<string>('JWT_REFRESH_SECRET'),
      expiresIn: this.REFRESH_TOKEN_EXPIRY,
    });

    // Calculate expiry date for refresh token
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7); // 7 days

    // Store refresh token in database
    const refreshTokenEntity = new RefreshToken(user, refreshToken, expiresAt);
    refreshTokenEntity.userAgent = userAgent;
    refreshTokenEntity.ipAddress = ipAddress;

    await this.em.persistAndFlush(refreshTokenEntity);

    const expiresIn = 120 * 24 * 60 * 60;

    return new AuthResponseDto(accessToken, refreshToken, expiresIn, user);
  }

  /**
   * Hash password
   */
  private async hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, this.SALT_ROUNDS);
  }

  /**
   * Verify password
   */
  private async verifyPassword(
    password: string,
    hashedPassword: string,
  ): Promise<boolean> {
    return bcrypt.compare(password, hashedPassword);
  }

  /**
   * Reset password
   */
  async resetPassword(
    userId: string,
    oldPassword: string,
    newPassword: string,
  ): Promise<void> {
    const user = await this.userRepository.findOne({
      id: userId,
      deletedAt: null,
    });

    if (!user) {
      throw new NotFoundException('User not found', ErrorCode.USER_NOT_FOUND);
    }

    // Verify old password
    const isPasswordValid = await this.verifyPassword(
      oldPassword,
      user.password,
    );

    if (!isPasswordValid) {
      throw new UnauthorizedException(
        'Invalid old password',
        ErrorCode.PASSWORD_MISMATCH,
      );
    }

    // Check if new password is same as old password
    if (oldPassword === newPassword) {
      throw new BadRequestException(
        'New password must be different from old password',
        ErrorCode.BAD_REQUEST,
      );
    }

    // Hash new password
    const hashedPassword = await this.hashPassword(newPassword);

    // Update password
    user.password = hashedPassword;
    await this.em.flush();
  }

  /**
   * Cleanup expired tokens (can be called by a scheduled job)
   */
  async cleanupExpiredTokens(): Promise<void> {
    await this.refreshTokenRepository.deleteExpiredTokens();
    await this.refreshTokenRepository.deleteRevokedTokens(30); // Delete revoked tokens older than 30 days
  }
}
