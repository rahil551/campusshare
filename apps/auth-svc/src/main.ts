import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  // Faculty requests carry an ID card image (up to 2 MB, about 2.7 MB as base64).
  app.useBodyParser('json', { limit: '4mb' });
  const config = app.get(ConfigService);
  const port = config.get('PORT') ?? 3001;
  await app.listen(port);
}
bootstrap();