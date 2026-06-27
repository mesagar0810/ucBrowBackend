import { Module } from '@nestjs/common';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { GroupService } from './group.service';
import { GroupController } from './group.controller';
import { Group } from './entities/group.entity';
import { GroupFarm } from './entities/group-farm.entity';
import { GroupSupervisor } from './entities/group-supervisor.entity';

@Module({
  imports: [MikroOrmModule.forFeature([Group, GroupFarm, GroupSupervisor])],
  controllers: [GroupController],
  providers: [GroupService],
  exports: [GroupService],
})
export class GroupModule {}
