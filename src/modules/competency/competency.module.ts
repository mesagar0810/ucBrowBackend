import { Module } from '@nestjs/common';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { Competency } from './entities/competency.entity';
import { CompetencyService } from './competency.service';
import { CompetencyController } from './competency.controller';

@Module({
  imports: [MikroOrmModule.forFeature([Competency])],
  controllers: [CompetencyController],
  providers: [CompetencyService],
  exports: [CompetencyService],
})
export class CompetencyModule {}

