import { Module } from '@nestjs/common';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { Farm } from '../farm/entities/farm.entity';
import { Plot } from '../plot/entities/plot.entity';
import { Task } from '../task/entities/task.entity';
import { Activity } from '../activity/entities/activity.entity';
import { TaskCategory } from '../task-category/entities/task-category.entity';
import { User } from '../user/entities/user.entity';
import { DemoDataService } from './services/demo-data.service';
import { DemoDataCron } from './tasks/demo-data.cron';

@Module({
  imports: [
    MikroOrmModule.forFeature([Farm, Plot, Task, Activity, TaskCategory, User]),
  ],
  providers: [DemoDataService, DemoDataCron],
  exports: [DemoDataService],
})
export class DemoModule {}
