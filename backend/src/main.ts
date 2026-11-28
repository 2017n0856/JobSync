import { NestFactory, Reflector } from '@nestjs/core';
import { ClassSerializerInterceptor, Logger, ValidationPipe } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { AllExceptionsFilter } from './common/filters/http-exception.filter';
import { assertEncryptionKey } from './common/crypto/encryption';
import { requestContextMiddleware } from './common/request-context';

const PLACEHOLDER_SECRETS = ['your-super-secret-jwt-key-here', 'your-secret-key'];

function assertRequiredEnv() {
  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret || PLACEHOLDER_SECRETS.includes(jwtSecret) || jwtSecret.length < 32) {
    throw new Error(
      'JWT_SECRET must be set to a random value of at least 32 characters (see env.example).',
    );
  }
  assertEncryptionKey();
}

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    logger: ['log', 'error', 'warn'],
  });
  assertRequiredEnv();

  // Gives the audit log access to the signed-in user.
  app.use(requestContextMiddleware);

  const apiPrefix = process.env.API_PREFIX || 'api/v1';
  app.setGlobalPrefix(apiPrefix);

  const corsOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
  app.enableCors({ origin: corsOrigins, credentials: true });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  // Strips @Exclude() fields (passwords, portal credentials, bank details) from every response.
  app.useGlobalInterceptors(new ClassSerializerInterceptor(app.get(Reflector)));
  app.useGlobalFilters(new AllExceptionsFilter());

  const config = new DocumentBuilder()
    .setTitle('JobSync API')
    .setDescription('JobSync backend: clients, workers, tasks, institutes')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  SwaggerModule.setup('docs', app, SwaggerModule.createDocument(app, config));

  const port = process.env.PORT || 3000;
  await app.listen(port);

  const logger = new Logger('Bootstrap');
  logger.log(`API:     http://localhost:${port}/${apiPrefix}`);
  logger.log(`Swagger: http://localhost:${port}/docs`);
  logger.log(`CORS:    ${corsOrigins.join(', ')}`);
}

bootstrap();
