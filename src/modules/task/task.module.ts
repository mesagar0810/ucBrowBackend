import { Module, OnModuleInit } from '@nestjs/common';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { TaskService } from './task.service';
import { TaskController } from './task.controller';
import { Task } from './entities/task.entity';
import { Activity } from '../activity/entities/activity.entity';
import { ChangeLogModule } from '../changelog/changelog.module';
import { UploadModule } from '../upload/upload.module';
import { UserModule } from '../user/user.module';
import { TaskUploadService } from './services/task-upload.service';
import { TaskUploadProcessor } from './queue/task-upload.processor';
import { TaskMetricsV2Service } from './services/task-metrics-v2.service';
import { TaskTemplateService } from './services/task-import-template.service';

@Module({
  imports: [
    MikroOrmModule.forFeature([Task, Activity]),
    ChangeLogModule,
    UploadModule,
    UserModule,
  ],
  controllers: [TaskController],
  providers: [
    TaskService,
    TaskUploadService,
    TaskMetricsV2Service,
    TaskTemplateService,   // ← ADD
  ],
  exports: [TaskService, TaskUploadService, TaskMetricsV2Service],
})
export class TaskModule implements OnModuleInit {
  constructor(private readonly taskUploadService: TaskUploadService) {}

  onModuleInit() {
    TaskUploadProcessor.getInstance(this.taskUploadService);
  }
}