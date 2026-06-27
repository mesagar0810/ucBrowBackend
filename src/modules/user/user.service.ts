import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@mikro-orm/nestjs';
import { EntityManager } from '@mikro-orm/core';
import * as bcrypt from 'bcrypt';
import { User, UserStatus } from './entities/user.entity';
import { Role } from '../role/entities/role.entity';
import { UserRepository } from './repositories/user.repository';
import { RoleRepository } from '../role/repositories/role.repository';
import { UserFarmAccessRepository } from './repositories/user-farm-access.repository';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { AssignRolesDto } from './dto/assign-roles.dto';
import { AssignFarmAccessDto } from './dto/assign-farm-access.dto';
import { LoggerService } from '../../common/logger/logger.service';
import { UserDeletionRequest } from './entities/user-deletion-request.entity';
import { UserFarmAccess } from './entities/user-farm-access.entity';
import { Farm } from '../farm/entities/farm.entity';
import { AppConfigService } from '../app-config/app-config.service';
import { SortOrder } from '../../common/constants/sort-order.enum';
import { UpdatePreferencesDto } from './dto/update-preferences.dto';

@Injectable()
export class UserService {
  private readonly SALT_ROUNDS = 12;

  constructor(
    @InjectRepository(User)
    private readonly userRepository: UserRepository,
    @InjectRepository(Role)
    private readonly roleRepository: RoleRepository,
    @InjectRepository(UserFarmAccess)
    private readonly userFarmAccessRepository: UserFarmAccessRepository,
    private readonly em: EntityManager,
    private readonly logger: LoggerService,
    private readonly appConfigService: AppConfigService,
  ) {
    this.logger.setContext(UserService.name);
  }

  /**
   * Records an account-deletion request. Does not delete or soft-delete the
   * user — it only stores the request for later follow-up.
   */
  async requestDeletion(
    user: User,
    reason?: string,
    source?: string,
  ): Promise<{ request: UserDeletionRequest; alreadyExisted: boolean }> {
    // If the user already has a pending request, return it instead of creating
    // a duplicate (keeps the endpoint idempotent).
    const existing = await this.em.findOne(UserDeletionRequest, {
      user,
      status: 'PENDING',
    });
    if (existing) {
      return { request: existing, alreadyExisted: true };
    }

    const request = new UserDeletionRequest(user, reason, source);
    await this.em.persistAndFlush(request);
    return { request, alreadyExisted: false };
  }

  async create(createUserDto: CreateUserDto): Promise<User> {
    this.logger.debug(`Creating user: ${createUserDto.username}`);

    if (createUserDto.email) {
      const emailExists = await this.userRepository.emailExists(
        createUserDto.email,
      );
      if (emailExists) {
        this.logger.warn(`Email already exists: ${createUserDto.email}`);
        throw new ConflictException('Email already exists');
      }
    }

    const usernameExists = await this.userRepository.usernameExists(
      createUserDto.username,
    );
    if (usernameExists) {
      this.logger.warn(`Username already exists: ${createUserDto.username}`);
      throw new ConflictException('Username already exists');
    }

    try {
      // Decrypt password from frontend
      const decryptedPassword = this.appConfigService.decryptPassword(
        createUserDto.password,
      );

      // Hash password before creating user
      const hashedPassword = await bcrypt.hash(
        decryptedPassword,
        this.SALT_ROUNDS,
      );

      const user = new User(
        createUserDto.username,
        createUserDto.email,
        createUserDto.firstName,
        createUserDto.lastName,
        hashedPassword,
      );

      if (createUserDto.contactNo) user.contactNo = createUserDto.contactNo;
      if (createUserDto.address) user.address = createUserDto.address;
      if (createUserDto.profileImageUrl)
        user.profileImageUrl = createUserDto.profileImageUrl;
      if (createUserDto.status) user.status = createUserDto.status;

      // Assign roles (required)
      for (const roleId of createUserDto.roleIds) {
        const role = await this.roleRepository.findOneActive({ id: roleId });
        if (!role) {
          throw new NotFoundException(`Role with ID ${roleId} not found`);
        }
        user.roles.add(role);
      }

      await this.userRepository.createEntity(user);

      this.logger.logEvent('user.created', {
        userId: user.id,
        username: user.username,
        email: user.email,
      });

      return user;
    } catch (error) {
      // If it's a BadRequestException (decryption failed), re-throw it
      if (error instanceof BadRequestException) {
        throw error;
      }
      // Otherwise, re-throw as-is
      throw error;
    }
  }

  async findAll(
    page: number = 1,
    limit: number = 10,
    sort?: string,
    order?: SortOrder,
    q?: string,
  ): Promise<{ data: User[]; total: number; page: number; limit: number }> {
    const where: any = { deletedAt: null };
    if (q) {
      where.$or = [
        { firstName: { $ilike: `%${q}%` } },
        { lastName: { $ilike: `%${q}%` } },
        { email: { $ilike: `%${q}%` } },
        { username: { $ilike: `%${q}%` } },
      ];
    }

    const [data, total] = await this.userRepository.findAndCountWithRoles(
      where,
      {
        limit,
        offset: (page - 1) * limit,
        orderBy: sort && order ? { [sort]: order } : { firstName: SortOrder.ASC },
      },
    );

    return { data, total, page, limit };
  }

  async findOne(id: string): Promise<User> {
    this.logger.debug(`Finding user by ID: ${id}`);

    const user = await this.userRepository.findOneWithRoles({ id });
    if (!user) {
      this.logger.warn(`User not found with ID: ${id}`);
      throw new NotFoundException(`User with ID ${id} not found`);
    }
    return user;
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.userRepository.findByEmail(email);
  }

  async update(id: string, updateUserDto: UpdateUserDto): Promise<User> {
    const user = await this.findOne(id);

    if (updateUserDto.email && updateUserDto.email !== user.email) {
      const emailExists = await this.userRepository.emailExists(
        updateUserDto.email,
      );
      if (emailExists) {
        throw new ConflictException('Email already exists');
      }
    }

    if (updateUserDto.username && updateUserDto.username !== user.username) {
      const usernameExists = await this.userRepository.usernameExists(
        updateUserDto.username,
      );
      if (usernameExists) {
        throw new ConflictException('Username already exists');
      }
    }

    // Handle password update with decryption
    if (updateUserDto.password) {
      try {
        const decryptedPassword = this.appConfigService.decryptPassword(
          updateUserDto.password,
        );
        user.password = await bcrypt.hash(decryptedPassword, this.SALT_ROUNDS);
        delete updateUserDto.password; // Remove from update object to avoid double assignment
      } catch (error) {
        // If it's a BadRequestException (decryption failed), re-throw it
        if (error instanceof BadRequestException) {
          throw error;
        }
        throw error;
      }
    }

    // Handle role updates
    if (updateUserDto.roleIds) {
      user.roles.removeAll();
      for (const roleId of updateUserDto.roleIds) {
        const role = await this.roleRepository.findOneActive({ id: roleId });
        if (!role) {
          throw new NotFoundException(`Role with ID ${roleId} not found`);
        }
        user.roles.add(role);
      }
      delete updateUserDto.roleIds; // Remove from update object
    }

    // Remove undefined/null values from updateUserDto
    const cleanedDto: any = {};
    for (const [key, value] of Object.entries(updateUserDto)) {
      if (value !== undefined && value !== null) {
        cleanedDto[key] = value;
      }
    }

    // Only call updateEntity if there are other fields to update
    if (Object.keys(cleanedDto).length > 0) {
      await this.userRepository.updateEntity(user, cleanedDto);
    } else {
      // Just flush the entity manager if only password/roles were updated
      await this.em.flush();
    }

    this.logger.logEvent('user.updated', {
      userId: id,
      changes: updateUserDto,
    });

    return user;
  }

  async updateMyPreferences(
    userId: string,
    updatePreferencesDto: UpdatePreferencesDto,
  ): Promise<User> {
    const user = await this.findOne(userId);

    user.preferences =
      updatePreferencesDto.preferences === undefined
        ? user.preferences
        : updatePreferencesDto.preferences;

    await this.em.flush();

    this.logger.logEvent('user.preferences_updated', {
      userId,
    });

    return user;
  }

  async remove(id: string): Promise<void> {
    const user = await this.findOne(id);
    await this.userRepository.softDelete(user);
  }

  async findActiveUsers(): Promise<User[]> {
    return this.userRepository.findActiveUsers();
  }

  async verifyEmail(id: string): Promise<User> {
    const user = await this.findOne(id);
    await this.userRepository.verifyEmail(user);
    return user;
  }

  async findWithRoles(id: string): Promise<User> {
    const user = await this.userRepository.findWithRoles(id);
    if (!user) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }
    return user;
  }

  async findWithRolesAndPermissions(id: string): Promise<any> {
    const user = await this.userRepository.findWithRolesAndPermissions(id);
    if (!user) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }

    const roles = user.roles.isInitialized()
      ? user.roles.getItems().map((role) => ({
          id: role.id,
          name: role.name,
          description: role.description ?? null,
          permissions: role.permissions.isInitialized()
            ? role.permissions.getItems().map((permission) => ({
                id: permission.id,
                resource: permission.resource,
                action: permission.action,
                description: permission.description ?? null,
              }))
            : [],
        }))
      : [];

    return { ...user, roles };
  }

  async assignRoles(id: string, assignRolesDto: AssignRolesDto): Promise<User> {
    const user = await this.userRepository.findWithRoles(id);
    if (!user) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }

    // Clear existing roles
    user.roles.removeAll();

    // Add new roles
    for (const roleId of assignRolesDto.roleIds) {
      const role = await this.roleRepository.findOneActive({ id: roleId });
      if (!role) {
        throw new NotFoundException(`Role with ID ${roleId} not found`);
      }
      user.roles.add(role);
    }

    await this.userRepository.getEntityManager().flush();

    this.logger.logEvent('user.roles_assigned', {
      userId: id,
      roleCount: assignRolesDto.roleIds.length,
    });

    return user;
  }

  async assignFarmAccess(
    userId: string,
    assignFarmAccessDto: AssignFarmAccessDto,
  ): Promise<void> {
    const user = await this.findOne(userId);

    // Remove all existing farm access for this user
    const existingAccess = await this.userFarmAccessRepository.find({ user });
    if (existingAccess.length > 0) {
      await this.em.removeAndFlush(existingAccess);
    }

    // If farmIds is undefined or null, grant access to ALL farms
    if (
      assignFarmAccessDto.farmIds === undefined ||
      assignFarmAccessDto.farmIds === null
    ) {
      const allFarmsAccess = new UserFarmAccess(user, undefined);
      await this.em.persistAndFlush(allFarmsAccess);

      this.logger.logEvent('user.farm_access_granted', {
        userId,
        accessType: 'all_farms',
      });

      return;
    }

    // If farmIds is an empty array, remove all access (already done above)
    if (assignFarmAccessDto.farmIds.length === 0) {
      this.logger.logEvent('user.farm_access_revoked', {
        userId,
        accessType: 'no_farms',
      });
      return;
    }

    // Grant access to specific farms
    for (const farmId of assignFarmAccessDto.farmIds) {
      const farm = await this.em.findOne(Farm, { id: farmId });
      if (!farm) {
        throw new NotFoundException(`Farm with ID ${farmId} not found`);
      }

      const farmAccess = new UserFarmAccess(user, farm);
      this.em.persist(farmAccess);
    }

    await this.em.flush();

    this.logger.logEvent('user.farm_access_granted', {
      userId,
      accessType: 'specific_farms',
      farmCount: assignFarmAccessDto.farmIds.length,
    });
  }

  async getUserFarmAccess(userId: string): Promise<UserFarmAccess[]> {
    const user = await this.findOne(userId);
    return this.userFarmAccessRepository.find({ user }, { populate: ['farm'] });
  }

  async revokeFarmAccess(userId: string, farmIds: string[]): Promise<void> {
    const user = await this.findOne(userId);

    for (const farmId of farmIds) {
      const farm = await this.em.findOne(Farm, { id: farmId });
      if (!farm) {
        throw new NotFoundException(`Farm with ID ${farmId} not found`);
      }

      const access = await this.userFarmAccessRepository.findOne({
        user,
        farm,
      });
      if (access) {
        await this.em.removeAndFlush(access);
      }
    }

    this.logger.logEvent('user.farm_access_revoked', {
      userId,
      farmCount: farmIds.length,
    });
  }
}
