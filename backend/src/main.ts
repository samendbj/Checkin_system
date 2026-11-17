import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const configService = app.get(ConfigService);

  // Face photos are sent as base64 JSON, which exceeds the 100kb default
  app.useBodyParser('json', { limit: '12mb' });

  const corsOrigins = (configService.get<string>('CORS_ORIGINS') || '*')
    .split(',')
    .map((o) => o.trim());

  app.enableCors({
    origin: corsOrigins.includes('*') ? true : corsOrigins,
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  app.setGlobalPrefix('api');

  const port = configService.get<number>('PORT') || 3001;
  await app.listen(port);
  // eslint-disable-next-line no-console
  console.log(`AMC Check-In API running on http://localhost:${port}/api`);
}
bootstrap();
