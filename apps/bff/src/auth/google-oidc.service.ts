
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as client from 'openid-client';

export type LoginCheck = { state: string; nonce: string; codeVerifier: string };

@Injectable()
export class GoogleOidcService {
  private oidcConfig?: Promise<client.Configuration>;

  constructor(private readonly config: ConfigService) {}

  private oidc() {
    this.oidcConfig ??= client
      .discovery(
        new URL('https://accounts.google.com'),
        this.config.getOrThrow<string>('GOOGLE_CLIENT_ID'),
        this.config.getOrThrow<string>('GOOGLE_CLIENT_SECRET'),
      )
      .catch((err) => {
        this.oidcConfig = undefined;
        throw err;
      });
    return this.oidcConfig;
  }

  private redirectUri() {
    return `${this.config.getOrThrow<string>('PUBLIC_URL')}/auth/callback`;
  }

  async start(): Promise<LoginCheck & { url: string }> {
    const codeVerifier = client.randomPKCECodeVerifier();
    const state = client.randomState();
    const nonce = client.randomNonce();
    const url = client.buildAuthorizationUrl(await this.oidc(), {
      redirect_uri: this.redirectUri(),
      scope: 'openid email profile',
      code_challenge: await client.calculatePKCECodeChallenge(codeVerifier),
      code_challenge_method: 'S256',
      state,
      nonce,
      prompt: 'select_account',
    });
    return { url: url.href, state, nonce, codeVerifier };
  }

  async finish(callbackUrl: URL, check: LoginCheck): Promise<string> {
    const tokens = await client.authorizationCodeGrant(await this.oidc(), callbackUrl, {
      pkceCodeVerifier: check.codeVerifier,
      expectedState: check.state,
      expectedNonce: check.nonce,
    });
    if (!tokens.id_token) throw new Error('Google returned no ID token');
    return tokens.id_token;
  }
}