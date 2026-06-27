import { Module } from '@nestjs/common';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { User } from './entities/user.entity';
import { Role } from '../role/entities/role.entity';
import { UserFarmAccess } from './entities/user-farm-access.entity';
import { UserDeletionRequest } from './entities/user-deletion-request.entity';
import { UserService } from './user.service';
import { UserController } from './user.controller';
import { LoggerService } from '../../common/logger/logger.service';
import { AppConfigModule } from '../app-config/app-config.module';

@Module({
  imports: [
    MikroOrmModule.forFeature([User, Role, UserFarmAccess, UserDeletionRequest]),
    AppConfigModule,
  ],
  controllers: [UserController],
  providers: [UserService, LoggerService],
  exports: [UserService],
})
export class UserModule {}
