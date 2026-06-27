import { Injectable } from '@nestjs/common';
import type { Request } from 'express';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy } from 'passport-local';
import { AuthService } from '../auth.service';
import { UnauthorizedException } from '../../../common/exceptions/api.exception';
import { ErrorCode } from '../../../common/constants/error-codes.constant';

@Injectable()
export class LocalStrategy extends PassportStrategy(Strategy) {
  constructor(private readonly authService: AuthService) {
    super({
      usernameField: 'email',
      passwordField: 'password',
      passReqToCallback: true,
    });
  }

  async validate(
    req: Request,
    email: string,
    password: string,
  ): Promise<any> {
    const body = (req?.body ?? {}) as Record<string, string | undefined>;
    const resolvedIdentifier = email ?? body.email ?? body.username;

    if (!resolvedIdentifier) {
      throw new UnauthorizedException(
        'Invalid credentials',
        ErrorCode.INVALID_CREDENTIALS,
      );
    }

    const user = await this.authService.validateUser(
      resolvedIdentifier,
      password,
    );

    if (!user) {
      throw new UnauthorizedException(
        'Invalid credentials',
        ErrorCode.INVALID_CREDENTIALS,
      );
    }

    return user;
  }
}
