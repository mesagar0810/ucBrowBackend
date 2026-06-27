import { Module } from '@nestjs/common';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { CultivationService } from './cultivation.service';
import { CultivationController } from './cultivation.controller';
import { Cultivation } from './entities/cultivation.entity';

@Module({
  imports: [MikroOrmModule.forFeature([Cultivation])],
  controllers: [CultivationController],
  providers: [CultivationService],
  exports: [CultivationService],
})
export class CultivationModule {}
