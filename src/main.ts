import * as dotenv from 'dotenv';
dotenv.config();
import * as express from 'express';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { jwtSecret, optionalAuth } from './common/authentication.middleware';
import { applySecurity } from './common/security';
import { initSentinel } from './common/sentinel';

async function bootstrap() {
  jwtSecret(); // fail fast when JWT_SECRET is missing

  const app = await NestFactory.create(AppModule);

  // Headers, CORS and rate limits go first so abusive clients are rejected before any work is done.
  applySecurity(app);

  const guard = initSentinel();
  if (guard) {
    // Body parser first, so payloads can be inspected.
    app.use(express.json({ limit: '100kb' }));
    // Populate req.user when a valid token is sent, so Sentinel can identify the caller.
    app.use(optionalAuth);
    app.use(guard);
  } else {
    // tslint:disable-next-line:no-console
    console.warn('SENTINEL_DSN is not set: SentinelAI protection is disabled.');
  }

  await app.listen(process.env.PORT || 5000);
}
bootstrap();
