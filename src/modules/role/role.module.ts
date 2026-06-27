import { Module } from '@nestjs/common';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { Role } from './entities/role.entity';
import { Permission } from '../permission/entities/permission.entity';
import { RoleService } from './role.service';
import { RoleController } from './role.controller';
import { LoggerService } from '../../common/logger/logger.service';

@Module({
  imports: [MikroOrmModule.forFeature([Role, Permission])],
  controllers: [RoleController],
  providers: [RoleService, LoggerService],
  exports: [RoleService],
})
export class RoleModule {}
