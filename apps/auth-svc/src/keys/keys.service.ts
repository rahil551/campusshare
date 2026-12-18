import { Injectable, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { readFile } from 'node:fs/promises';
import { exportJWK, importPKCS8, importSPKI, type JWK } from 'jose';

type SigningKey = Awaited<ReturnType<typeof importPKCS8>>;

@Injectable()
export class KeysService implements OnModuleInit {
  readonly kid: string;
  private privateKey!: SigningKey;
  private publicJwk!: JWK;

  constructor(private readonly config: ConfigService) {
    this.kid = config.getOrThrow<string>('JWT_KEY_ID');
  }

  async onModuleInit() {
    const privatePem = await readFile(this.config.getOrThrow<string>('JWT_PRIVATE_KEY_PATH'), 'utf8');
    const publicPem = await readFile(this.config.getOrThrow<string>('JWT_PUBLIC_KEY_PATH'), 'utf8');

    this.privateKey = await importPKCS8(privatePem, 'RS256');
    const publicKey = await importSPKI(publicPem, 'RS256', { extractable: true });

    this.publicJwk = {
      ...(await exportJWK(publicKey)),
      kid: this.kid,
      alg: 'RS256',
      use: 'sig',
    };
  }

  getSigningKey() {
    return this.privateKey;
  }

  getJwks() {
    return { keys: [this.publicJwk] };
  }
}