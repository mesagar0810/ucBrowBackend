import { Module } from '@nestjs/common';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { HttpModule } from '@nestjs/axios';
import { AssetType } from './entities/asset-type.entity';
import { Asset } from './entities/asset.entity';
import { AssetAssignment } from './entities/asset-assignment.entity';
import { DataStream } from './entities/data-stream.entity';
import { Observation } from './entities/observation.entity';
import { ForecastRun } from './entities/forecast-run.entity';
import { ForecastValue } from './entities/forecast-value.entity';
import { OnboardingTemplate } from './entities/onboarding-template.entity';
import { DataSourceType } from './entities/data-source-type.entity';
import { AssetTypeService } from './services/asset-type.service';
import { AssetService } from './services/asset.service';
import { AssetAssignmentService } from './services/asset-assignment.service';
import { DataStreamService } from './services/data-stream.service';
import { ObservationService } from './services/observation.service';
import { ForecastService } from './services/forecast.service';
import { OnboardingTemplateService } from './services/onboarding-template.service';
import { DataSourceTypeService } from './services/data-source-type.service';
import { AssetTypeController } from './controllers/asset-type.controller';
import { AssetController } from './controllers/asset.controller';
import { AssetAssignmentController } from './controllers/asset-assignment.controller';
import { DataStreamController } from './controllers/data-stream.controller';
import { ObservationController } from './controllers/observation.controller';
import { ForecastController } from './controllers/forecast.controller';
import { OnboardingTemplateController } from './controllers/onboarding-template.controller';
import { DataSourceTypeController } from './controllers/data-source-type.controller';

@Module({
  imports: [
    HttpModule,
    MikroOrmModule.forFeature([
      AssetType,
      Asset,
      AssetAssignment,
      DataStream,
      Observation,
      ForecastRun,
      ForecastValue,
      OnboardingTemplate,
      DataSourceType,
    ]),
  ],
  controllers: [
    AssetTypeController,
    AssetController,
    AssetAssignmentController,
    DataStreamController,
    ObservationController,
    ForecastController,
    OnboardingTemplateController,
    DataSourceTypeController,
  ],
  providers: [
    AssetTypeService,
    AssetService,
    AssetAssignmentService,
    DataStreamService,
    ObservationService,
    ForecastService,
    OnboardingTemplateService,
    DataSourceTypeService,
  ],
  exports: [
    AssetTypeService,
    AssetService,
    AssetAssignmentService,
    DataStreamService,
    ObservationService,
    ForecastService,
    OnboardingTemplateService,
    DataSourceTypeService,
  ],
})
export class SensorModule { }
