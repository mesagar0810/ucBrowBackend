import { EntityRepository } from '@mikro-orm/postgresql';
import { FilterQuery, RequiredEntityData } from '@mikro-orm/core';
import { BaseEntity } from './base.entity';
import { SortOptionsDto } from '../dto/sort-options.dto';
import { SortOrder } from '../constants/sort-order.enum';

export class BaseRepository<T extends BaseEntity> extends EntityRepository<T> {
  /**
   * Find all entities (excluding soft deleted)
   */
  async findAllActive(
    where: FilterQuery<T> = {} as FilterQuery<T>,
  ): Promise<T[]> {
    return this.find(
      Object.assign({}, where, { deletedAt: null }) as FilterQuery<T>,
    );
  }

  /**
   * Find one entity by id (excluding soft deleted)
   */
  async findOneActive(where: FilterQuery<T>): Promise<T | null> {
    return this.findOne(
      Object.assign({}, where, { deletedAt: null }) as FilterQuery<T>,
    );
  }

  /**
   * Soft delete an entity
   */
  async softDelete(entity: T): Promise<void> {
    entity.deletedAt = new Date();
    await this.getEntityManager().flush();
  }

  /**
   * Soft delete entities by filter
   */
  async softDeleteBy(where: FilterQuery<T>): Promise<number> {
    return this.nativeUpdate(where, { deletedAt: new Date() } as any);
  }

  /**
   * Restore a soft deleted entity
   */
  async restore(entity: T): Promise<void> {
    entity.deletedAt = undefined;
    await this.getEntityManager().flush();
  }

  /**
   * Create a new entity
   */
  async createEntity(data: RequiredEntityData<T>): Promise<T> {
    const entity = this.create(data);
    await this.getEntityManager().persistAndFlush(entity);
    return entity;
  }

  /**
   * Update an entity
   */
  async updateEntity(entity: T, data: Partial<T>): Promise<T> {
    this.assign(entity, data as any);
    await this.getEntityManager().flush();
    return entity;
  }

  /**
   * Delete an entity permanently
   */
  async deleteEntity(entity: T): Promise<void> {
    await this.getEntityManager().removeAndFlush(entity);
  }

  /**
   * Find and count entities with pagination and dynamic sorting
   * @param where - Filter query for entities
   * @param options - MikroORM find options (populate, limit, offset, etc.) - orderBy will be overridden
   * @param sortOptions - Optional sorting configuration from query params
   * @param defaultSortField - Default field to sort by if no sort option provided
   * @param defaultSortOrder - Default sort order if no order provided
   * @returns Tuple of [entities, total count]
   */
  async findAndCountWithOptions(
    where: FilterQuery<T>,
    options: any,
    sortOptions?: SortOptionsDto,
    defaultSortField: string = 'createdAt',
    defaultSortOrder: SortOrder = SortOrder.DESC,
  ) {
    const orderDir = sortOptions?.order ?? defaultSortOrder;
    let orderBy: Record<string, unknown>;

    if (sortOptions?.sort) {
      const sort = sortOptions.sort;
      if (sort.includes('.')) {
        const parts = sort.split('.');
        const current: Record<string, unknown> = {};
        let ref: Record<string, unknown> = current;
        for (let i = 0; i < parts.length; i++) {
          if (i === parts.length - 1) {
            ref[parts[i]] = orderDir;
          } else {
            ref[parts[i]] = {};
            ref = ref[parts[i]] as Record<string, unknown>;
          }
        }
        orderBy = current;
      } else {
        orderBy = { [sort]: orderDir };
      }
    } else {
      orderBy = { [defaultSortField]: defaultSortOrder };
    }

    return this.findAndCount(where, {
      ...options,
      orderBy: orderBy as any,
    });
  }
}
