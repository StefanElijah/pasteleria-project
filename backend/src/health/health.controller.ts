import { Controller, Get, Inject } from '@nestjs/common';
import type Redis from 'ioredis';
import { EmailService } from '../notificaciones/email.service';
import { OutboxService } from '../messaging/outbox/outbox.service';
import { RabbitMQService } from '../messaging/rabbitmq/rabbitmq.service';

@Controller('health')
export class HealthController {
  constructor(
    @Inject('PrismaClient') private readonly prisma: any,
    @Inject('REDIS_CLIENT') private readonly redis: Redis,
    private readonly rabbit: RabbitMQService,
    private readonly outbox: OutboxService,
    private readonly email: EmailService,
  ) {}

  @Get()
  async check() {
    const checks: Record<string, any> = {};

    try {
      await this.prisma.$queryRaw`SELECT 1`;
      checks.database = { ok: true };
    } catch (error: any) {
      checks.database = { ok: false, error: error?.message || String(error) };
    }

    try {
      await this.redis.ping();
      checks.redis = { ok: true };
    } catch (error: any) {
      checks.redis = { ok: false, error: error?.message || String(error) };
    }

    checks.rabbitmq = { ok: this.rabbit.isConnected() };
    checks.email = { configured: this.email.isConfigured };

    try {
      checks.outbox = { pending: await this.outbox.getPendingCount() };
    } catch (error: any) {
      checks.outbox = { pending: null, error: error?.message || String(error) };
    }

    const criticalOk = checks.database.ok;
    const allOk =
      criticalOk &&
      checks.redis.ok &&
      checks.rabbitmq.ok &&
      checks.email.configured;

    return {
      status: allOk ? 'ok' : criticalOk ? 'degraded' : 'error',
      timestamp: new Date().toISOString(),
      checks,
    };
  }
}
