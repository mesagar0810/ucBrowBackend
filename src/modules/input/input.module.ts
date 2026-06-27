import { Module } from '@nestjs/common';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { Input } from './entities/input.entity';
import { InputService } from './input.service';
import { InputController } from './input.controller';

@Module({
  imports: [MikroOrmModule.forFeature([Input])],
  controllers: [InputController],
  providers: [InputService],
  exports: [InputService],
})
export class InputModule {}

