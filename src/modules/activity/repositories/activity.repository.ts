import { FilterQuery } from '@mikro-orm/core';
import { raw } from '@mikro-orm/postgresql';
import { Activity } from '../entities/activity.entity';
import { BaseRepository } from '../../../common/database/base.repository';
import { taskPriorityWeightSubquery } from '../../../common/database';
import { SortOptionsDto } from '../../../common/dto/sort-options.dto';
import { SortOrder } from '../../../common/constants/sort-order.enum';

export class ActivityRepository extends BaseRepository<Activity> {
  override async findAndCountWithOptions(
    where: FilterQuery<Activity>,
    options: any,
    sortOptions?: SortOptionsDto,
    defaultSortField: string = 'createdAt',
    defaultSortOrder: SortOrder = SortOrder.DESC,
  ) {
    if (sortOptions?.sort === 'task.priority') {
      const orderDir = sortOptions.order ?? defaultSortOrder;
      const orderBy = {
        [raw((alias) => taskPriorityWeightSubquery(alias))]: orderDir,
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
