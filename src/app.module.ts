import { Module } from '@nestjs/common';
import { SentryModule } from '@sentry/nestjs/setup';
import { APP_INTERCEPTOR, APP_FILTER } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { DatabaseModule } from './common/database/database.module';
import { LoggerModule } from './common/logger/logger.module';
import { AuthModule } from './modules/auth/auth.module';
import { UserModule } from './modules/user/user.module';
import { RoleModule } from './modules/role/role.module';
import { PermissionModule } from './modules/permission/permission.module';
import { FarmModule } from './modules/farm/farm.module';
import { GroupModule } from './modules/group/group.module';
import { PlotModule } from './modules/plot/plot.module';
import { CropModule } from './modules/crop/crop.module';
import { CropPlanModule } from './modules/crop-plan/crop-plan.module';
import { CultivationModule } from './modules/cultivation/cultivation.module';
import { TaskCategoryModule } from './modules/task-category/task-category.module';
import { TaskModule } from './modules/task/task.module';
import { ActivityModule } from './modules/activity/activity.module';
import { UploadModule } from './modules/upload/upload.module';
import { AppConfigModule } from './modules/app-config/app-config.module';
import { SensorModule } from './modules/sensor/sensor.module';
import { ForecastModule } from './modules/forecast/forecast.module';
import { DemoModule } from './modules/demo/demo.module';
import { AuditModule } from './modules/audit/audit.module';
import { AuditInterceptor } from './modules/audit/interceptors/audit.interceptor';
import { AuditExceptionFilter } from './modules/audit/filters/audit-exception.filter';
import { ChangeLogModule } from './modules/changelog/changelog.module';
import { EquipmentModule } from './modules/equipment/equipment.module';
import { CompetencyModule } from './modules/competency/competency.module';
import { InputModule } from './modules/input/input.module';
import { PopModule } from './modules/pop/pop.module';
import { SwiModule } from './modules/swi/swi.module';
import { IntegrationsModule } from './modules/integrations/integrations.module';
import { TranslationModule } from './modules/translation/translation.module';
import { ScheduleModule } from '@nestjs/schedule';

@Module({
  imports: [
    SentryModule.forRoot(),
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    ScheduleModule.forRoot(),
    LoggerModule,
    DatabaseModule,
    AuditModule,
    ChangeLogModule,
    AuthModule,
    UserModule,
    RoleModule,
    PermissionModule,
    FarmModule,
    GroupModule,
    PlotModule,
    CropModule,
    CropPlanModule,
    CultivationModule,
    TaskCategoryModule,
    TaskModule,
    ActivityModule,
    UploadModule,
    AppConfigModule,
    SensorModule,
    ForecastModule,
    DemoModule,
    EquipmentModule,
    CompetencyModule,
    InputModule,
    PopModule,
    SwiModule,
    IntegrationsModule,
    TranslationModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_INTERCEPTOR,
      useClass: AuditInterceptor,
    },
    {
      provide: APP_FILTER,
      useClass: AuditExceptionFilter,
    },
  ],
})
export class AppModule { }
