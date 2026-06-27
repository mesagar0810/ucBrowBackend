import { FilterQuery } from '@mikro-orm/core';
import { raw } from '@mikro-orm/postgresql';
import { Task } from '../entities/task.entity';
import { BaseRepository } from '../../../common/database/base.repository';
import { priorityWeightOrderSql } from '../../../common/database';
import { SortOptionsDto } from '../../../common/dto/sort-options.dto';
import { SortOrder } from '../../../common/constants/sort-order.enum';

export class TaskRepository extends BaseRepository<Task> {
  override async findAndCountWithOptions(
    where: FilterQuery<Task>,
    options: any,
    sortOptions?: SortOptionsDto,
    defaultSortField: string = 'createdAt',
    defaultSortOrder: SortOrder = SortOrder.DESC,
  ) {
    if (sortOptions?.sort === 'priority') {
      const orderDir = sortOptions.order ?? defaultSortOrder;
      const orderBy = {
        [raw((alias) => priorityWeightOrderSql(alias))]: orderDir,
      };
      return this.findAndCount(where, {
        ...options,
        orderBy: orderBy as any,
      });
    }
    return super.findAndCountWithOptions(
      where,
      options,
      sortOptions,
      defaultSortField,
      defaultSortOrder,
    );
  }
}
