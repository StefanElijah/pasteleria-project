import { Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { RabbitMQService } from '../rabbitmq/rabbitmq.service';
import {
  createEventEnvelope,
  type CreateEventInput,
  type EventEnvelope,
} from '../events/event-envelope';

export interface OutboxRow {
  id: string;
  eventId: string;
  eventType: string;
  version: number;
  aggregateType: string;
  aggregateId: string;
  payload: any;
  correlationId: string | null;
  causationId: string | null;
  attempts: number;
  createdAt: Date;
}

@Injectable()
export class OutboxService {
  private readonly logger = new Logger(OutboxService.name);
  private readonly maxAttempts: number;
  private readonly baseDelayMs: number;

  constructor(
    @Inject('PrismaClient') private readonly prisma: any,
    private readonly rabbit: RabbitMQService,
    config: ConfigService,
  ) {
    this.maxAttempts = Number(config.get('OUTBOX_MAX_ATTEMPTS', 10));
    this.baseDelayMs = Number(config.get('OUTBOX_BASE_DELAY_MS', 5000));
  }

  async enqueue(tx: any, input: CreateEventInput): Promise<EventEnvelope> {
    const event = createEventEnvelope(input);

    await tx.outboxEvent.create({
      data: {
        eventId: event.eventId,
        eventType: event.eventType,
        version: event.version,
        aggregateType: event.aggregateType,
        aggregateId: event.aggregateId,
        payload: event.payload as any,
        correlationId: event.correlationId,
        causationId: event.causationId,
        status: 'PENDIENTE',
      },
    });

    return event;
  }

  async publishPending(limit = 20): Promise<number> {
    const rows = await this.prisma.$queryRaw<OutboxRow[]>`
      UPDATE "outbox_events"
      SET "status" = 'PROCESANDO'::"EstadoOutbox",
          "lockedAt" = NOW(),
          "updatedAt" = NOW()
      WHERE "id" IN (
        SELECT "id"
        FROM "outbox_events"
        WHERE ("status" = 'PENDIENTE'::"EstadoOutbox" AND "availableAt" <= NOW())
           OR ("status" = 'PROCESANDO'::"EstadoOutbox" AND "lockedAt" < NOW() - INTERVAL '5 minutes')
        ORDER BY "createdAt" ASC
        LIMIT ${limit}
        FOR UPDATE SKIP LOCKED
      )
      RETURNING *;
    `;

    if (!rows.length) return 0;

    let published = 0;

    for (const row of rows) {
      const event: EventEnvelope = {
        eventId: row.eventId,
        eventType: row.eventType,
        version: row.version,
        occurredAt: new Date(row.createdAt).toISOString(),
        correlationId: row.correlationId || row.eventId,
        causationId: row.causationId,
        aggregateType: row.aggregateType,
        aggregateId: row.aggregateId,
        producer: 'mil-sabores-api',
        payload: row.payload,
      };

      try {
        await this.rabbit.publishEvent(event);
        await this.markPublished(row.id);
        published += 1;
      } catch (error: any) {
        await this.markPublishFailure(row, error);
      }
    }

    return published;
  }

  async getPendingCount(): Promise<number> {
    return this.prisma.outboxEvent.count({
      where: { status: { in: ['PENDIENTE', 'PROCESANDO'] } },
    });
  }

  async cleanupPublished(retentionDays = 90): Promise<number> {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - retentionDays);

    const result = await this.prisma.outboxEvent.deleteMany({
      where: {
        status: 'PUBLICADO',
        publishedAt: { lt: cutoff },
      },
    });

    return result.count;
  }

  private async markPublished(id: string): Promise<void> {
    await this.prisma.outboxEvent.update({
      where: { id },
      data: {
        status: 'PUBLICADO',
        publishedAt: new Date(),
        lastError: null,
        lockedAt: null,
      },
    });
  }

  private async markPublishFailure(row: OutboxRow, error: any): Promise<void> {
    const attempts = row.attempts + 1;
    const message = this.truncate(error?.message || String(error));

    if (attempts >= this.maxAttempts) {
      await this.prisma.outboxEvent.update({
        where: { id: row.id },
        data: {
          status: 'FALLIDO',
          attempts,
          lastError: message,
          lockedAt: null,
        },
      });
      this.logger.error(
        `Evento ${row.eventId} (${row.eventType}) agotó reintentos: ${message}`,
      );
      return;
    }

    const delay = Math.min(
      this.baseDelayMs * 2 ** (attempts - 1),
      60 * 60 * 1000,
    );
    const jitter = Math.floor(Math.random() * 1000);
    const availableAt = new Date(Date.now() + delay + jitter);

    await this.prisma.outboxEvent.update({
      where: { id: row.id },
      data: {
        status: 'PENDIENTE',
        attempts,
        lastError: message,
        availableAt,
        lockedAt: null,
      },
    });

    this.logger.warn(
      `No se pudo publicar ${row.eventId}; reintento ${attempts}/${this.maxAttempts} en ${delay}ms: ${message}`,
    );
  }

  private truncate(value: string, max = 2000): string {
    return value.length > max ? value.slice(0, max) : value;
  }
}
