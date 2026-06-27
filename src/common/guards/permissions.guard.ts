import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PERMISSIONS_KEY } from '../decorators/permissions.decorator';

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredPermissions = this.reflector.getAllAndOverride<string[]>(
      PERMISSIONS_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!requiredPermissions || requiredPermissions.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const user = request.user;

    // user is populated by JwtStrategy.validate() which eagerly loads roles.permissions
    if (!user) {
      return false;
    }

    // Collect all permissions from the already-loaded collection (no extra DB queries)
    const allPermissions: string[] = [];

    for (const role of user.roles) {
      for (const permission of role.permissions) {
        allPermissions.push(`${permission.resource}:${permission.action}`);
      }
    }

    // Check if user has all required permissions
    return requiredPermissions.every((permission) =>
      allPermissions.includes(permission),
    );
  }
}
