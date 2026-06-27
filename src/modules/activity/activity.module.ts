import { Module } from '@nestjs/common';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { ActivityService } from './activity.service';
import { ActivityController } from './activity.controller';
import { Activity } from './entities/activity.entity';
import { ActivityAttachment } from './entities/activity-attachment.entity';
import { ActivityAttachmentService } from './services/activity-attachment.service';
import { ChangeLogModule } from '../changelog/changelog.module';
import { UploadModule } from '../upload/upload.module';

@Module({
  imports: [
    MikroOrmModule.forFeature([Activity, ActivityAttachment]),
    ChangeLogModule,
    UploadModule,
  ],
  controllers: [ActivityController],
  providers: [ActivityService, ActivityAttachmentService],
  exports: [ActivityService, ActivityAttachmentService],
})
export class ActivityModule {}
