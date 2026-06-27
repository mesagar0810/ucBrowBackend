import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@mikro-orm/nestjs';
import { Role } from './entities/role.entity';
import { Permission } from '../permission/entities/permission.entity';
import { RoleRepository } from './repositories/role.repository';
import { PermissionRepository } from '../permission/repositories/permission.repository';
import { CreateRoleDto } from './dto/create-role.dto';
import { UpdateRoleDto } from './dto/update-role.dto';
import { AssignPermissionsDto } from './dto/assign-permissions.dto';
import { LoggerService } from '../../common/logger/logger.service';

@Injectable()
export class RoleService {
  constructor(
    @InjectRepository(Role)
    private readonly roleRepository: RoleRepository,
    @InjectRepository(Permission)
    private readonly permissionRepository: PermissionRepository,
    private readonly logger: LoggerService,
  ) {
    this.logger.setContext(RoleService.name);
  }

  async create(createRoleDto: CreateRoleDto): Promise<Role> {
    this.logger.debug(`Creating role: ${createRoleDto.name}`);

    const exists = await this.roleRepository.roleExists(createRoleDto.name);
    if (exists) {
      this.logger.warn(`Role already exists: ${createRoleDto.name}`);
      throw new ConflictException('Role already exists');
    }

    const role = new Role(createRoleDto.name, createRoleDto.description);
    await this.roleRepository.createEntity(role);

    this.logger.logEvent('role.created', {
      roleId: role.id,
      name: role.name,
    });

    return role;
  }

  async findAll(
    page: number = 1,
    limit: number = 10,
  ): Promise<{ data: Role[]; total: number; page: number; limit: number }> {
    const [data, total] = await this.roleRepository.findAndCount(
      { deletedAt: null },
      {
        limit,
        offset: (page - 1) * limit,
        orderBy: { createdAt: 'DESC' },
      },
    );

    return { data, total, page, limit };
  }

  async findOne(id: string): Promise<Role> {
    this.logger.debug(`Finding role by ID: ${id}`);

    const role = await this.roleRepository.findOneActive({ id });
    if (!role) {
      this.logger.warn(`Role not found: ${id}`);
      throw new NotFoundException(`Role with ID ${id} not found`);
    }
    return role;
  }

  async findWithPermissions(id: string): Promise<any> {
    const role = await this.roleRepository.findWithPermissions(id);
    if (!role) {
      throw new NotFoundException(`Role with ID ${id} not found`);
    }
    return this.serializeRoleWithPermissions(role);
  }

  async update(id: string, updateRoleDto: UpdateRoleDto): Promise<Role> {
    const role = await this.findOne(id);

    if (updateRoleDto.name && updateRoleDto.name !== role.name) {
      const exists = await this.roleRepository.roleExists(updateRoleDto.name);
      if (exists) {
        throw new ConflictException('Role name already exists');
      }
    }

    await this.roleRepository.updateEntity(role, updateRoleDto);

    this.logger.logEvent('role.updated', {
      roleId: role.id,
      changes: updateRoleDto,
    });

    return role;
  }

  async remove(id: string): Promise<void> {
    const role = await this.findOne(id);
    await this.roleRepository.softDelete(role);

    this.logger.logEvent('role.deleted', { roleId: id });
  }

  async assignPermissions(
    id: string,
    assignPermissionsDto: AssignPermissionsDto,
  ): Promise<any> {
    const role = await this.roleRepository.findWithPermissions(id);
    if (!role) {
      throw new NotFoundException(`Role with ID ${id} not found`);
    }

    // Clear existing permissions
    role.permissions.removeAll();

    // Add new permissions
    for (const permissionId of assignPermissionsDto.permissionIds) {
      const permission = await this.permissionRepository.findOneActive({
        id: permissionId,
      });
      if (!permission) {
        throw new NotFoundException(
          `Permission with ID ${permissionId} not found`,
        );
      }
      role.permissions.add(permission);
    }

    await this.roleRepository.getEntityManager().flush();

    this.logger.logEvent('role.permissions_assigned', {
      roleId: id,
      permissionCount: assignPermissionsDto.permissionIds.length,
    });

    return this.serializeRoleWithPermissions(role);
  }

  /**
   * Serialize role with permissions explicitly.
   * Role.permissions is hidden by default to prevent accidental leakage.
   */
  private serializeRoleWithPermissions(role: Role): any {
    return {
      id: role.id,
      name: role.name,
      description: role.description ?? null,
      createdAt: role.createdAt,
      updatedAt: role.updatedAt,
      deletedAt: role.deletedAt ?? null,
      permissions: role.permissions.isInitialized()
        ? role.permissions.getItems().map((permission) => ({
            id: permission.id,
            resource: permission.resource,
            action: permission.action,
            description: permission.description ?? null,
          }))
        : [],
    };
  }
}
