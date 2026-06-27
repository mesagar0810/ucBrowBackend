import { Injectable, BadRequestException } from '@nestjs/common';
import * as crypto from 'crypto';

@Injectable()
export class AppConfigService {
  // Hardcoded encryption configuration
  private readonly ENCRYPTION_KEY = 'a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6'; // 32 bytes for AES-256
  private readonly ALGORITHM = 'aes-256-cbc';
  private readonly IV_LENGTH = 16;

  getPublicConfig() {
    return {
      encryption: {
        key: this.ENCRYPTION_KEY,
        algorithm: this.ALGORITHM,
        ivLength: this.IV_LENGTH,
      },
      version: '1.0.0',
    };
  }

  /**
   * Decrypt encrypted password from frontend
   */
  decryptPassword(encryptedData: string): string {
    try {
      // Validate input
      if (!encryptedData || typeof encryptedData !== 'string') {
        throw new BadRequestException('Invalid password format');
      }

      const parts = encryptedData.split(':');
      if (parts.length !== 2) {
        throw new BadRequestException(
          'Invalid encrypted password format. Expected format: iv:encryptedData',
        );
      }

      const iv = Buffer.from(parts[0], 'hex');
      const encryptedText = Buffer.from(parts[1], 'hex');

      // Validate IV length
      if (iv.length !== this.IV_LENGTH) {
        throw new BadRequestException(
          `Invalid IV length. Expected ${this.IV_LENGTH} bytes`,
        );
      }

      const decipher = crypto.createDecipheriv(
        this.ALGORITHM,
        Buffer.from(this.ENCRYPTION_KEY),
        iv,
      );

      let decrypted = decipher.update(encryptedText);
      decrypted = Buffer.concat([decrypted, decipher.final()]);

      return decrypted.toString();
    } catch (error) {
      // If it's already a BadRequestException, re-throw it
      if (error instanceof BadRequestException) {
        throw error;
      }
      // Otherwise, wrap it in a BadRequestException
      throw new BadRequestException(
        'Failed to decrypt password. Please check the encryption format.',
      );
    }
  }

  /**
   * Encrypt password (for testing purposes)
   */
  encryptPassword(text: string): string {
    const iv = crypto.randomBytes(this.IV_LENGTH);
    const cipher = crypto.createCipheriv(
      this.ALGORITHM,
      Buffer.from(this.ENCRYPTION_KEY),
      iv,
    );

    let encrypted = cipher.update(text);
    encrypted = Buffer.concat([encrypted, cipher.final()]);

    return iv.toString('hex') + ':' + encrypted.toString('hex');
  }
}
