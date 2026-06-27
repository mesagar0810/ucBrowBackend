import { Module } from '@nestjs/common';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { CropPlanService } from './crop-plan.service';
import { CropPlanController } from './crop-plan.controller';
import { CropPlan } from './entities/crop-plan.entity';

@Module({
  imports: [MikroOrmModule.forFeature([CropPlan])],
  controllers: [CropPlanController],
  providers: [CropPlanService],
  exports: [CropPlanService],
})
export class CropPlanModule {}
