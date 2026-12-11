import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { configureApp } from './bootstrap';
import { AppLogger } from './logging/app-logger';

async function main(): Promise<void> {
  const app = await NestFactory.create(AppModule, { logger: false });
  configureApp(app);
  const port = Number(process.env.PORT ?? 3000);
  await app.listen(port);
  new AppLogger('bootstrap').info('app.started', { port });
}

void main();
