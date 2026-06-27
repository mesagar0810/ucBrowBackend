import {
  Controller,
  Post,
  Body,
  UseGuards,
  Req,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import type { Request } from 'express';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiBody,
} from '@nestjs/swagger';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { AuthResponseDto } from './dto/auth-response.dto';
import { LocalAuthGuard } from './guards/local-auth.guard';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { Public } from './decorators/public.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { User } from '../user/entities/user.entity';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) { }

  // Registration route is disabled - users must be created by admin
  // @Public()
  // @Post('register')
  // @HttpCode(HttpStatus.CREATED)
  // async register(
  //   @Body() registerDto: RegisterDto,
  //   @Req() req: Request,
  // ): Promise<AuthResponseDto> {
  //   const userAgent = req.headers['user-agent'];
  //   const ipAddress = req.ip;

  //   return this.authService.register(registerDto, userAgent, ipAddress);
  // }

  @Public()
  @UseGuards(LocalAuthGuard)
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'User login',
    description: 'Authenticate user and return access and refresh tokens.',
  })
  @ApiBody({ type: LoginDto })
  @ApiResponse({
    status: 200,
    description: 'Login successful',
    type: AuthResponseDto,
  })
  @ApiResponse({
    status: 401,
    description: 'Invalid credentials',
    schema: {
      example: {
        errorCode: 'ERR_1001',
        message: 'Invalid credentials',
        timestamp: '2024-01-01T00:00:00.000Z',
        path: '/auth/login',
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Validation error',
    schema: {
      example: {
        errorCode: 'ERR_1002',
        message: 'Validation failed',
        errors: [
          {
            field: 'email',
            message: 'email must be a string',
            value: '',
          },
        ],
      },
    },
  })
  async login(@Body() loginDto: LoginDto, @Req() req: Request) {
    const userAgent = req.headers['user-agent'];
    const ipAddress = req.ip;

    return this.authService.login(loginDto, userAgent, ipAddress);
  }

  @Public()
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Refresh access token',
    description: 'Get a new access token using a valid refresh token.',
  })
  @ApiBody({ type: RefreshTokenDto })
  @ApiResponse({
    status: 200,
    description: 'Token refreshed successfully',
    type: AuthResponseDto,
  })
  @ApiResponse({
    status: 401,
    description: 'Invalid or expired refresh token',
    schema: {
      example: {
        errorCode: 'ERR_1001',
        message: 'Invalid or expired refresh token',
        timestamp: '2024-01-01T00:00:00.000Z',
        path: '/auth/refresh',
      },
    },
  })
  async refresh(@Body() refreshTokenDto: RefreshTokenDto, @Req() req: Request) {
    const userAgent = req.headers['user-agent'];
    const ipAddress = req.ip;

    return this.authService.refreshAccessToken(
      refreshTokenDto.refreshToken,
      userAgent,
      ipAddress,
    );
  }

  @UseGuards(JwtAuthGuard)
  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Logout user',
    description: 'Invalidate the provided refresh token. User will need to login again.',
  })
  @ApiBody({ type: RefreshTokenDto })
  @ApiResponse({
    status: 204,
    description: 'Logout successful',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - Invalid or missing JWT token',
  })
  async logout(@Body() refreshTokenDto: RefreshTokenDto): Promise<void> {
    await this.authService.logout(refreshTokenDto.refreshToken);
  }

  @UseGuards(JwtAuthGuard)
  @Post('logout-all')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Logout from all devices',
    description: 'Invalidate all refresh tokens for the current user. User will be logged out from all devices.',
  })
  @ApiResponse({
    status: 204,
    description: 'Logged out from all devices successfully',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - Invalid or missing JWT token',
  })
  async logoutAll(@CurrentUser() user: User): Promise<void> {
    await this.authService.logoutAll(user);
  }

  @UseGuards(JwtAuthGuard)
  @Post('me')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Get current user profile',
    description: 'Retrieve detailed information about the currently authenticated user.',
  })
  @ApiResponse({
    status: 200,
    description: 'User profile retrieved successfully',
    schema: {
      example: {
        id: '123e4567-e89b-12d3-a456-426614174000',
        username: 'john_doe',
        email: 'john.doe@example.com',
        firstName: 'John',
        lastName: 'Doe',
        fullName: 'John Doe',
        status: 'ACTIVE',
        contactNo: '+1234567890',
        address: '123 Main St',
        profileImageUrl: 'https://example.com/profile.jpg',
        roles: [{ id: '123e4567-e89b-12d3-a456-426614174001', name: 'admin' }],
        preferences: {
          theme: 'dark',
          language: 'en',
        },
        isEmailVerified: true,
        lastLoginAt: '2024-01-01T00:00:00.000Z',
        createdAt: '2024-01-01T00:00:00.000Z',
      },
    },
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - Invalid or missing JWT token',
  })
  async getCurrentUser(@CurrentUser() user: User) {
    const roles = await user.roles.loadItems();

    return {
      id: user.id,
      username: user.username,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      fullName: user.fullName,
      status: user.status,
      contactNo: user.contactNo,
      address: user.address,
      profileImageUrl: user.profileImageUrl,
      localization: user.localization ?? null,
      roles: roles.map((role) => ({ id: role.id, name: role.name })),
      preferences: user.preferences ?? null,
      isEmailVerified: user.isEmailVerified,
      lastLoginAt: user.lastLoginAt,
      createdAt: user.createdAt,
    };
  }

  @UseGuards(JwtAuthGuard)
  @Post('reset-password')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({
    summary: 'Reset password',
    description: 'Change password for the currently authenticated user. Requires old password for verification.',
  })
  @ApiBody({ type: ResetPasswordDto })
  @ApiResponse({
    status: 200,
    description: 'Password reset successfully',
    schema: {
      example: {
        message: 'Password reset successfully',
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid old password or validation error',
    schema: {
      example: {
        errorCode: 'ERR_1002',
        message: 'Invalid old password',
        timestamp: '2024-01-01T00:00:00.000Z',
        path: '/auth/reset-password',
      },
    },
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - Invalid or missing JWT token',
  })
  async resetPassword(
    @CurrentUser() user: User,
    @Body() resetPasswordDto: ResetPasswordDto,
  ): Promise<{ message: string }> {
    await this.authService.resetPassword(
      user.id,
      resetPasswordDto.oldPassword,
      resetPasswordDto.newPassword,
    );
    return { message: 'Password reset successfully' };
  }
}
