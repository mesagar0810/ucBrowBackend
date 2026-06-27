import { Global, Module } from '@nestjs/common';
import { TranslationService } from './translation.service';
import { TranslationInterceptor } from './translation.interceptor';

@Global()
@Module({
  providers: [TranslationService, TranslationInterceptor],
  exports: [TranslationService, TranslationInterceptor],
})
export class TranslationModule {}
