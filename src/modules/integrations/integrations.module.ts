import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { SensorModule } from '../sensor/sensor.module';
import { FylloIngestionService } from './fyllo/fyllo-ingestion.service';
import { FylloController } from './fyllo/fyllo.controller';
import { Integration } from './entities/integration.entity';
import { IntegrationRun } from './entities/integration-run.entity';
import { SoilData } from './neoperk/entities/soil-data.entity';
import { NeoperkController } from './neoperk/neoperk.controller';
import { NeoperkService } from './neoperk/neoperk.service';
import { NeoperkBasicAuthGuard } from './neoperk/guards/neoperk-basic-auth.guard';

@Module({
  imports: [
    HttpModule,
    MikroOrmModule.forFeature([Integration, IntegrationRun, SoilData]),
    SensorModule,
  ],
  controllers: [FylloController, NeoperkController],
  providers: [FylloIngestionService, NeoperkService, NeoperkBasicAuthGuard],
  exports: [MikroOrmModule],
})
export class IntegrationsModule {}
