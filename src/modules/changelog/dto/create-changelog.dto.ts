import { ChangeAction, TriggeredBy } from '../entities/changelog.entity';

export class CreateChangeLogDto {
  entityType: string;
  entityId: string;
  action: ChangeAction;
  oldData?: Record<string, any>;
  newData?: Record<string, any>;
  changes?: Record<string, any>;
  triggeredBy: TriggeredBy;
  userId?: string;
  metadata?: Record<string, any>;
}
