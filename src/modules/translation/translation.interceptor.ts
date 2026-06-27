import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Observable, from } from 'rxjs';
import { switchMap } from 'rxjs/operators';
import { TranslationService } from './translation.service';
import { TRANSLATABLE_FIELDS_KEY } from './translatable-fields.decorator';

/**
 * Translates configured response fields based on the Accept-Language header.
 *
 * Must run AFTER TransformInterceptor in the response pipeline so it operates
 * on the already-serialized plain JSON (register it BEFORE TransformInterceptor
 * in useGlobalInterceptors). It is a no-op unless the handler is annotated with
 * @TranslatableFields and the requested language is an allow-listed target.
 */
@Injectable()
export class TranslationInterceptor implements NestInterceptor {
  constructor(
    private readonly reflector: Reflector,
    private readonly translationService: TranslationService,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const fields = this.reflector.get<string[]>(
      TRANSLATABLE_FIELDS_KEY,
      context.getHandler(),
    );

    const request = context.switchToHttp().getRequest();
    const targetLang = this.parseAcceptLanguage(request.headers?.['accept-language']);

    if (!fields?.length || !this.translationService.isTranslatable(targetLang)) {
      return next.handle();
    }

    return next.handle().pipe(
      switchMap((response) =>
        from(this.translateResponse(response, fields, targetLang as string)),
      ),
    );
  }

  /** Picks the first language code, e.g. "hi-IN,en;q=0.9" -> "hi". */
  private parseAcceptLanguage(header: unknown): string | undefined {
    if (typeof header !== 'string' || !header.trim()) return undefined;
    return header.split(',')[0].trim().split('-')[0].toLowerCase();
  }

  private async translateResponse(
    response: any,
    fields: string[],
    targetLang: string,
  ): Promise<any> {
    if (!response || typeof response !== 'object') return response;

    const items: any[] = Array.isArray(response.data)
      ? response.data
      : [response.data];

    // Collect unique strings across every item/field to minimize API calls.
    const unique = new Set<string>();
    for (const item of items) {
      if (!item || typeof item !== 'object') continue;
      for (const field of fields) {
        const value = item[field];
        if (typeof value === 'string' && value.trim()) unique.add(value);
      }
    }
    if (unique.size === 0) return response;

    const originals = Array.from(unique);
    const translated = await this.translationService.translateBatch(
      originals,
      targetLang,
    );
    const map = new Map<string, string>();
    originals.forEach((orig, i) => {
      const t = translated[i];
      if (typeof t === 'string') map.set(orig, t);
    });

    for (const item of items) {
      if (!item || typeof item !== 'object') continue;
      for (const field of fields) {
        const value = item[field];
        if (typeof value === 'string' && map.has(value)) {
          item[field] = map.get(value);
        }
      }
    }

    return response;
  }
}
