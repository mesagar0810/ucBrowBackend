import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import { timingSafeEqual } from 'crypto';

@Injectable()
export class NeoperkBasicAuthGuard implements CanActivate {
  private readonly username = 'neoperk_ingest';
  private readonly password = 'neoperk_secure_key_2026';

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const authHeader = request.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Basic ')) {
      throw new UnauthorizedException(
        'Missing or invalid Authorization header',
      );
    }

    const base64Credentials = authHeader.slice('Basic '.length);
    const credentials = Buffer.from(base64Credentials, 'base64').toString(
      'utf-8',
    );

    // Split on the first ':' only so passwords containing ':' stay intact.
    const separatorIndex = credentials.indexOf(':');
    if (separatorIndex === -1) {
      throw new UnauthorizedException('Invalid credentials');
    }
    const username = credentials.slice(0, separatorIndex);
    const password = credentials.slice(separatorIndex + 1);

    if (
      this.safeEqual(username, this.username) &&
      this.safeEqual(password, this.password)
    ) {
      return true;
    }

    throw new UnauthorizedException('Invalid credentials');
  }

  // Constant-time comparison to avoid leaking secrets via timing.
  private safeEqual(a: string, b: string): boolean {
    const aBuf = Buffer.from(a, 'utf-8');
    const bBuf = Buffer.from(b, 'utf-8');
    if (aBuf.length !== bBuf.length) {
      return false;
    }
    return timingSafeEqual(aBuf, bBuf);
  }
}
