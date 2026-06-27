import { Module } from '@nestjs/common';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { Crop } from './entities/crop.entity';
import { Variety } from './entities/variety.entity';
import { CropService } from './crop.service';
import { CropController } from './crop.controller';
import { VarietyService } from './variety.service';
import { VarietyController } from './variety.controller';

@Module({
  imports: [MikroOrmModule.forFeature([Crop, Variety])],
  controllers: [CropController, VarietyController],
  providers: [CropService, VarietyService],
  exports: [CropService, VarietyService],
})
export class CropModule {}
