import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createRemoteJWKSet, jwtVerify } from 'jose';

const GOOGLE_JWKS = createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'));

@Injectable()
export class GoogleVerifier {
  constructor(private readonly config: ConfigService) {}

  async verify(idToken: unknown) {
    if (typeof idToken !== 'string') throw new UnauthorizedException('Invalid Google sign-in.');
    try {
      const { payload } = await jwtVerify(idToken, GOOGLE_JWKS, {
        issuer: ['https://accounts.google.com', 'accounts.google.com'],
        audience: this.config.getOrThrow<string>('GOOGLE_CLIENT_ID'),
        algorithms: ['RS256'],
      });
      const { sub, email, email_verified } = payload;
      if (typeof sub !== 'string' || typeof email !== 'string' || email_verified !== true) {
        throw new Error('missing claims');
      }
      return { sub, email };
    } catch {
      throw new UnauthorizedException('Invalid Google sign-in.');
    }
  }
}