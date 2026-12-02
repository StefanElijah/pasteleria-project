import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { WorkerModule } from './worker.module';

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(WorkerModule);
  app.enableShutdownHooks();

  Logger.log('Worker de mensajería iniciado', 'Bootstrap');
}

bootstrap().catch((error) => {
  Logger.error(
    `No se pudo iniciar el worker: ${error?.message || error}`,
    error?.stack,
    'Bootstrap',
  );
  process.exit(1);
});
