import { Module } from '@nestjs/common';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { Pop } from './entities/pop.entity';
import { PopVersion } from './entities/pop-version.entity';
import { PopService } from './pop.service';
import { PopController } from './pop.controller';
import { Crop } from '../crop/entities/crop.entity';
import { Variety } from '../crop/entities/variety.entity';
import { User } from '../user/entities/user.entity';

@Module({
  imports: [
    MikroOrmModule.forFeature([Pop, PopVersion, Crop, Variety, User]),
  ],
  controllers: [PopController],
  providers: [PopService],
  exports: [PopService],
})
export class PopModule {}
