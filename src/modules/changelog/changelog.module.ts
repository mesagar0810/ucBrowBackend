import { Module } from '@nestjs/common';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { ChangeLog } from './entities/changelog.entity';
import { ChangeLogRepository } from './repositories/changelog.repository';
import { ChangeLogService } from './services/changelog.service';

@Module({
  imports: [MikroOrmModule.forFeature([ChangeLog])],
  providers: [ChangeLogService, ChangeLogRepository],
  exports: [ChangeLogService],
})
export class ChangeLogModule {}
