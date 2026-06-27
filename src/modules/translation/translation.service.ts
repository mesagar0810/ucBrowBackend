import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash } from 'crypto';
import {
  TranslateClient,
  TranslateTextCommand,
} from '@aws-sdk/client-translate';
import { redisConnection } from '../../config/redis.config';

const CACHE_PREFIX = 'txn:v1';
const CACHE_TTL_SECONDS = 7 * 24 * 60 * 60; // 7 days

@Injectable()
export class TranslationService {
  private readonly logger = new Logger(TranslationService.name);
  private readonly client: TranslateClient;
  private readonly sourceLang: string;
  private readonly supportedTargets: Set<string>;
  private readonly enabled: boolean;

  constructor(private readonly configService: ConfigService) {
    const region =
      this.configService.get<string>('AWS_REGION') || 'us-east-1';
    const accessKeyId =
      this.configService.get<string>('AWS_ACCESS_KEY_ID') || '';
    const secretAccessKey =
      this.configService.get<string>('AWS_SECRET_ACCESS_KEY') || '';

    this.sourceLang =
      this.configService.get<string>('TRANSLATE_SOURCE_LANG') || 'en';

    const targets =
      this.configService.get<string>('TRANSLATE_TARGET_LANGS') || 'hi';
    this.supportedTargets = new Set(
      targets
        .split(',')
        .map((l) => l.trim().toLowerCase())
        .filter(Boolean),
    );

    this.enabled = Boolean(accessKeyId && secretAccessKey);
    if (!this.enabled) {
      this.logger.warn(
        'AWS credentials not configured; translation is disabled (responses returned untranslated).',
      );
    }

    this.client = new TranslateClient({
      region,
      credentials: { accessKeyId, secretAccessKey },
    });
  }

  /** A target language is translatable only if it differs from the source and is allow-listed. */
  isTranslatable(targetLang: string | undefined | null): boolean {
    if (!this.enabled || !targetLang) return false;
    const target = targetLang.toLowerCase();
    return target !== this.sourceLang && this.supportedTargets.has(target);
  }

  /**
   * Translate a batch of strings into the target language.
   * Returns a same-length array; original text is preserved for empty input
   * and for any string that fails to translate. Never throws.
   */
  async translateBatch(
    texts: (string | null | undefined)[],
    targetLang: string,
  ): Promise<(string | null | undefined)[]> {
    if (!this.isTranslatable(targetLang)) return texts;
    const target = targetLang.toLowerCase();

    return Promise.all(
      texts.map((text) => this.translateOne(text, target)),
    );
  }

  private async translateOne(
    text: string | null | undefined,
    target: string,
  ): Promise<string | null | undefined> {
    if (!text || !text.trim()) return text;

    const cacheKey = this.buildCacheKey(text, target);

    try {
      const cached = await redisConnection.get(cacheKey);
      if (cached !== null) return cached;
    } catch (err) {
      this.logger.debug(`Translation cache read failed: ${String(err)}`);
    }

    let translated = text;
    try {
      const result = await this.client.send(
        new TranslateTextCommand({
          Text: text,
          SourceLanguageCode: this.sourceLang,
          TargetLanguageCode: target,
        }),
      );
      translated = result.TranslatedText ?? text;
    } catch (err) {
      this.logger.warn(`AWS Translate failed; returning original: ${String(err)}`);
      return text;
    }

    try {
      await redisConnection.set(cacheKey, translated, 'EX', CACHE_TTL_SECONDS);
    } catch (err) {
      this.logger.debug(`Translation cache write failed: ${String(err)}`);
    }

    return translated;
  }

  private buildCacheKey(text: string, target: string): string {
    const hash = createHash('sha256').update(text).digest('hex');
    return `${CACHE_PREFIX}:${this.sourceLang}:${target}:${hash}`;
  }
}
