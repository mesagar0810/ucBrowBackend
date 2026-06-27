import { Module } from '@nestjs/common';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { PlotService } from './plot.service';
import { PlotController } from './plot.controller';
import { Plot } from './entities/plot.entity';

@Module({
  imports: [MikroOrmModule.forFeature([Plot])],
  controllers: [PlotController],
  providers: [PlotService],
  exports: [PlotService],
})
export class PlotModule {}
