import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { UserRepository } from '../../user/repositories/user.repository';
import { UnauthorizedException } from '../../../common/exceptions/api.exception';
import { ErrorCode } from '../../../common/constants/error-codes.constant';

export interface JwtPayload {
  sub: string; // user id
  email?: string;
  username: string;
  iat?: number;
  exp?: number;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private readonly configService: ConfigService,
    private readonly userRepository: UserRepository,
  ) {
    const secret = configService.get<string>('JWT_ACCESS_SECRET');
    if (!secret) {
      throw new Error(
        'JWT_ACCESS_SECRET is not defined in environment variables',
      );
    }

    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: secret,
    });
  }

  async validate(payload: JwtPayload) {
    // Eager-load roles + permissions in one query so PermissionsGuard
    // can read from the already-populated collection without extra DB hits.
    const user = await this.userRepository.findWithRolesAndPermissions(payload.sub);

    if (!user) {
      throw new UnauthorizedException('Invalid token', ErrorCode.TOKEN_INVALID);
    }

    return user;
  }
}
