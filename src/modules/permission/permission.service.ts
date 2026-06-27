import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@mikro-orm/nestjs';
import { Permission } from './entities/permission.entity';
import { PermissionRepository } from './repositories/permission.repository';
import { CreatePermissionDto } from './dto/create-permission.dto';
import { UpdatePermissionDto } from './dto/update-permission.dto';
import { LoggerService } from '../../common/logger/logger.service';

@Injectable()
export class PermissionService {
  constructor(
    @InjectRepository(Permission)
    private readonly permissionRepository: PermissionRepository,
    private readonly logger: LoggerService,
  ) {
    this.logger.setContext(PermissionService.name);
  }

  async create(createPermissionDto: CreatePermissionDto): Promise<Permission> {
    this.logger.debug(
      `Creating permission: ${createPermissionDto.resource}:${createPermissionDto.action}`,
    );

    const exists = await this.permissionRepository.permissionExists(
      createPermissionDto.resource,
      createPermissionDto.action,
    );

    if (exists) {
      this.logger.warn(
        `Permission already exists: ${createPermissionDto.resource}:${createPermissionDto.action}`,
      );
      throw new ConflictException('Permission already exists');
    }

    const permission = new Permission(
      createPermissionDto.resource,
      createPermissionDto.action,
      createPermissionDto.description,
    );

    await this.permissionRepository.createEntity(permission);

    this.logger.logEvent('permission.created', {
      permissionId: permission.id,
      resource: permission.resource,
      action: permission.action,
    });

    return permission;
  }

  async findAll(
    page: number = 1,
    limit: number = 10,
  ): Promise<{
    data: Permission[];
    total: number;
    page: number;
    limit: number;
  }> {
    const [data, total] = await this.permissionRepository.findAndCount(
      { deletedAt: null },
      {
        limit,
        offset: (page - 1) * limit,
        orderBy: { createdAt: 'DESC' },
      },
    );

    return { data, total, page, limit };
  }

  async findByResource(resource: string): Promise<Permission[]> {
    return this.permissionRepository.findByResource(resource);
  }

  async findOne(id: string): Promise<Permission> {
    this.logger.debug(`Finding permission by ID: ${id}`);

    const permission = await this.permissionRepository.findOneActive({ id });
    if (!permission) {
      this.logger.warn(`Permission not found: ${id}`);
      throw new NotFoundException(`Permission with ID ${id} not found`);
    }
    return permission;
  }

  async findWithRoles(id: string): Promise<Permission> {
    const permission = await this.permissionRepository.findWithRoles(id);
    if (!permission) {
      throw new NotFoundException(`Permission with ID ${id} not found`);
    }
    return permission;
  }

  async update(
    id: string,
    updatePermissionDto: UpdatePermissionDto,
  ): Promise<Permission> {
    const permission = await this.findOne(id);

    if (updatePermissionDto.resource || updatePermissionDto.action) {
      const resource = updatePermissionDto.resource || permission.resource;
      const action = updatePermissionDto.action || permission.action;

      if (resource !== permission.resource || action !== permission.action) {
        const exists = await this.permissionRepository.permissionExists(
          resource,
          action,
        );
        if (exists) {
          throw new ConflictException(
            'Permission with this resource and action already exists',
          );
        }
      }
    }

    await this.permissionRepository.updateEntity(
      permission,
      updatePermissionDto,
    );

    this.logger.logEvent('permission.updated', {
      permissionId: permission.id,
      changes: updatePermissionDto,
    });

    return permission;
  }

  async remove(id: string): Promise<void> {
    const permission = await this.findOne(id);
    await this.permissionRepository.softDelete(permission);

    this.logger.logEvent('permission.deleted', { permissionId: id });
  }
}
