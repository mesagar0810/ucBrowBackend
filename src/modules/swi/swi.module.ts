import { Module } from '@nestjs/common';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { Swi } from './entities/swi.entity';
import { SwiService } from './swi.service';
import { SwiController } from './swi.controller';

@Module({
  imports: [MikroOrmModule.forFeature([Swi])],
  controllers: [SwiController],
  providers: [SwiService],
  exports: [SwiService],
})
export class SwiModule {}

