import { Module, Global } from '@nestjs/common';
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { AuditLog } from './entities/audit-log.entity';
import { AuditService } from './services/audit.service';
import { AuditInterceptor } from './interceptors/audit.interceptor';
import { AuditExceptionFilter } from './filters/audit-exception.filter';

@Global()
@Module({
  imports: [MikroOrmModule.forFeature([AuditLog])],
  providers: [AuditService, AuditInterceptor, AuditExceptionFilter],
  exports: [AuditService, AuditInterceptor, AuditExceptionFilter],
})
export class AuditModule {}
