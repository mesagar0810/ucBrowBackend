import { ChangeLog } from '../entities/changelog.entity';
import { BaseRepository } from '../../../common/database/base.repository';

export class ChangeLogRepository extends BaseRepository<ChangeLog> {
  async findByEntity(
    entityType: string,
    entityId: string,
  ): Promise<ChangeLog[]> {
    return this.find(
      { entityType, entityId },
      { orderBy: { createdAt: 'DESC' } },
    );
  }

  async findByEntityBetweenDates(
    entityType: string,
    entityId: string,
    fromDate: Date,
    toDate: Date,
  ): Promise<ChangeLog[]> {
    return this.find(
      {
        entityType,
        entityId,
        createdAt: { $gte: fromDate, $lte: toDate },
      },
      { orderBy: { createdAt: 'DESC' } },
    );
  }

  async findByUser(userId: string, limit: number = 100): Promise<ChangeLog[]> {
    return this.find({ userId }, { orderBy: { createdAt: 'DESC' }, limit });
  }

  async bulkCreate(changelogs: ChangeLog[]): Promise<void> {
    await this.getEntityManager().persistAndFlush(changelogs);
  }
}
