import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { PrismaModule } from './prisma/prisma.module';
import { RedisModule } from './redis/redis.module';
import { RabbitMQModule } from './messaging/rabbitmq/rabbitmq.module';
import { OutboxRelayModule } from './messaging/outbox/outbox-relay.module';
import { ConsumersModule } from './messaging/consumers/consumers.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    RedisModule,
    ScheduleModule.forRoot(),
    RabbitMQModule,
    OutboxRelayModule,
    ConsumersModule,
  ],
})
export class WorkerModule {}
