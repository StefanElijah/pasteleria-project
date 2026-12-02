import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { ChannelWrapper } from 'amqp-connection-manager';
import type { ConsumeMessage } from 'amqplib';
import type { EventEnvelope } from '../events/event-envelope';
import {
  InvalidEventError,
  parseEventEnvelope,
} from '../events/event-validator';
import {
  DEFAULT_MAX_RETRIES,
  dlqName,
  retryQueueName,
} from '../rabbitmq/rabbitmq.constants';

@Injectable()
export class ConsumerRunner {
  private readonly logger = new Logger(ConsumerRunner.name);
  private readonly maxRetries: number;

  constructor(config: ConfigService) {
    this.maxRetries = Number(
      config.get('RABBITMQ_MAX_RETRIES', DEFAULT_MAX_RETRIES),
    );
  }

  async handle(
    queue: string,
    message: ConsumeMessage,
    channel: ChannelWrapper,
    processor: (event: EventEnvelope) => Promise<void>,
  ): Promise<void> {
    let event: EventEnvelope;

    try {
      event = parseEventEnvelope(message.content);
    } catch (error: any) {
      this.logger.error(
        `Mensaje inválido en ${queue}; se envía a DLQ: ${error?.message || error}`,
      );
      await this.sendToDlq(queue, message, channel, error);
      channel.ack(message);
      return;
    }

    try {
      await processor(event);
      channel.ack(message);
    } catch (error: any) {
      const permanent =
        error?.permanent === true || error instanceof InvalidEventError;

      if (permanent) {
        this.logger.error(
          `Error permanente en ${queue} para ${event.eventType}/${event.eventId}: ${error?.message || error}`,
        );
        await this.sendToDlq(queue, message, channel, error, event);
        channel.ack(message);
        return;
      }

      await this.scheduleRetry(queue, message, channel, event, error);
      channel.ack(message);
    }
  }

  private async scheduleRetry(
    queue: string,
    message: ConsumeMessage,
    channel: ChannelWrapper,
    event: EventEnvelope,
    error: any,
  ): Promise<void> {
    const headers = message.properties.headers || {};
    const currentAttempt = Number(headers['x-retries'] || 0);

    if (currentAttempt >= this.maxRetries) {
      this.logger.error(
        `Mensaje ${event.eventType}/${event.eventId} agotó ${this.maxRetries} reintentos; se envía a DLQ.`,
      );
      await this.sendToDlq(queue, message, channel, error, event);
      return;
    }

    const nextAttempt = currentAttempt + 1;
    const retryQueue = retryQueueName(queue, nextAttempt);

    await channel.sendToQueue(retryQueue, message.content, {
      persistent: true,
      contentType: message.properties.contentType || 'application/json',
      contentEncoding: message.properties.contentEncoding,
      messageId: message.properties.messageId || event.eventId,
      correlationId: message.properties.correlationId || event.correlationId,
      type: event.eventType,
      appId: 'mil-sabores-worker',
      timestamp: Date.now(),
      headers: {
        ...headers,
        'x-retries': nextAttempt,
        'x-last-error': String(error?.message || error).slice(0, 1000),
        'x-original-queue': queue,
      },
    });

    this.logger.warn(
      `Reintento ${nextAttempt}/${this.maxRetries} para ${event.eventType}/${event.eventId} en ${retryQueue}: ${error?.message || error}`,
    );
  }

  private async sendToDlq(
    queue: string,
    message: ConsumeMessage,
    channel: ChannelWrapper,
    error: any,
    event?: EventEnvelope,
  ): Promise<void> {
    const headers = message.properties.headers || {};
    const dlq = dlqName(queue);

    await channel.sendToQueue(dlq, message.content, {
      persistent: true,
      contentType: message.properties.contentType || 'application/json',
      contentEncoding: message.properties.contentEncoding,
      messageId: message.properties.messageId || event?.eventId,
      correlationId: message.properties.correlationId || event?.correlationId,
      type: event?.eventType,
      appId: 'mil-sabores-worker',
      timestamp: Date.now(),
      headers: {
        ...headers,
        'x-error': String(error?.message || error).slice(0, 1000),
        'x-failed-at': new Date().toISOString(),
        'x-original-queue': queue,
      },
    });
  }
}
