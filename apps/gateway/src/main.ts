import { NestFactory } from '@nestjs/core';
import { GatewayModule } from './gateway.module';
import { Logger } from '@nestjs/common';

async function bootstrap() {
  process.title = 'gateway';
  const port = process.env.GATEWAY_PORT ?? 3000
  const logger = new Logger('GatewayBootstrap')

  const app = await NestFactory.create(GatewayModule);
  app.enableShutdownHooks()

  await app.listen(port, '0.0.0.0');

  logger.log(`Gateway running at port ${port}`)
}
bootstrap();

//create http controller that catalog talks to gateway
// service -> service
