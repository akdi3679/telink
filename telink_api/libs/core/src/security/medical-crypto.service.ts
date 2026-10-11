import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createCipheriv, createDecipheriv, randomBytes } from 'crypto';

/**
 * MedicalCryptoService - AES-256-GCM for medical fields at rest.
 *
 * Same format as CryptoService (OIDC keys), but a separate master key
 * (MEDICAL_MASTER_KEY) so medical data and signing keys are not
 * encryptable by the same secret. Compromise of one does not expose
 * the other.
 *
 * Format: base64( iv(12) || ciphertext || tag(16) )
 */
@Injectable()
export class MedicalCryptoService {
  private readonly logger = new Logger(MedicalCryptoService.name);
  private readonly masterKey: Buffer;

  constructor(private readonly config: ConfigService) {
    const b64 = this.config.get<string>('MEDICAL_MASTER_KEY');
    if (!b64) {
      throw new Error(
        'MEDICAL_MASTER_KEY is not set. Generate with: openssl rand -base64 32',
      );
    }
    const key = Buffer.from(b64, 'base64');
    if (key.length !== 32) {
      throw new Error('MEDICAL_MASTER_KEY must decode to 32 bytes (256 bits)');
    }
    this.masterKey = key;
  }

  encrypt(plaintext: string | null | undefined): string | null {
    if (plaintext == null || plaintext === '') return null;
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', this.masterKey, iv);
    const encrypted = Buffer.concat([
      cipher.update(plaintext, 'utf8'),
      cipher.final(),
    ]);
    const tag = cipher.getAuthTag();
    return Buffer.concat([iv, encrypted, tag]).toString('base64');
  }

  decrypt(payload: string | null | undefined): string | null {
    if (!payload) return null;
    const raw = Buffer.from(payload, 'base64');
    if (raw.length < 12 + 16) {
      this.logger.warn('Medical payload too short to decrypt');
      return null;
    }
    const iv = raw.subarray(0, 12);
    const tag = raw.subarray(raw.length - 16);
    const ciphertext = raw.subarray(12, raw.length - 16);
    const decipher = createDecipheriv('aes-256-gcm', this.masterKey, iv);
    decipher.setAuthTag(tag);
    try {
      return Buffer.concat([
        decipher.update(ciphertext),
        decipher.final(),
      ]).toString('utf8');
    } catch (e) {
      this.logger.error(`Medical decrypt failed: ${(e as Error).message}`);
      return null;
    }
  }
}