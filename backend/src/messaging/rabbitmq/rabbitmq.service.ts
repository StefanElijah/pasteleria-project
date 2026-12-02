import {
  Injectable,
  Logger,
  OnApplicationShutdown,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import amqp, {
  ChannelWrapper,
  type AmqpConnectionManager,
} from 'amqp-connection-manager';
import type { ConsumeMessage } from 'amqplib';
import type { EventEnvelope } from '../events/event-envelope';
import {
  DEFAULT_PREFETCH,
  dlqName,
  EMAIL_QUEUE,
  EMAIL_ROUTING_KEYS,
  MAIN_QUEUES,
  ORDER_PROCESSING_QUEUE,
  ORDER_PROCESSING_ROUTING_KEYS,
  RABBITMQ_DLX,
  RABBITMQ_EXCHANGE,
  RETRY_TIERS_MS,
  retryQueueName,
  retryQueueTtlMs,
} from './rabbitmq.constants';

export type MessageHandler = (
  message: ConsumeMessage,
  channel: ChannelWrapper,
) => Promise<void>;

@Injectable()
export class RabbitMQService implements OnModuleInit, OnApplicationShutdown {
  private readonly logger = new Logger(RabbitMQService.name);
  private connection?: AmqpConnectionManager;
  private channel?: ChannelWrapper;
  private consumerChannels: ChannelWrapper[] = [];
  private readonly queueType: string;
  private readonly prefetch: number;

  constructor(private readonly config: ConfigService) {
    this.queueType = this.config.get<string>('RABBITMQ_QUEUE_TYPE', 'quorum');
    this.prefetch = Number(
      this.config.get('RABBITMQ_PREFETCH', DEFAULT_PREFETCH),
    );
  }

  async onModuleInit(): Promise<void> {
    const url = this.buildUrl();
    this.connection = amqp.connect([url], {
      heartbeatIntervalInSeconds: 30,
      reconnectTimeInSeconds: 5,
    });

    this.connection.on('connect', () =>
      this.logger.log('Conectado a RabbitMQ'),
    );
    this.connection.on('disconnect', ({ err }) =>
      this.logger.warn(
        `Desconectado de RabbitMQ: ${err?.message || 'sin detalle'}`,
      ),
    );
    this.connection.on('connectFailed', ({ err }) =>
      this.logger.warn(`No se pudo conectar a RabbitMQ: ${err.message}`),
    );
    this.connection.on('blocked', ({ reason }) =>
      this.logger.warn(`RabbitMQ bloqueó al publicador: ${reason}`),
    );

    this.channel = this.connection.createChannel({
      name: 'mil-sabores-publisher',
      json: false,
      publishTimeout: 15_000,
      setup: async (channel) => this.assertTopology(channel),
    });

    try {
      await this.channel.waitForConnect();
      this.logger.log('Topología de RabbitMQ verificada');
    } catch (error: any) {
      this.logger.error(
        `RabbitMQ no disponible al iniciar; se reintentará en segundo plano: ${error?.message || error}`,
      );
    }
  }

  async onApplicationShutdown(): Promise<void> {
    await Promise.allSettled(
      this.consumerChannels.map((channel) => channel.close()),
    );
    await this.channel?.close().catch(() => undefined);
    await this.connection?.close().catch(() => undefined);
  }

  isConnected(): boolean {
    return this.connection?.isConnected() ?? false;
  }

  async publishEvent(event: EventEnvelope): Promise<void> {
    if (!this.channel) {
      throw new Error('Canal de RabbitMQ no inicializado');
    }

    await this.channel.publish(
      RABBITMQ_EXCHANGE,
      event.eventType,
      Buffer.from(JSON.stringify(event)),
      {
        persistent: true,
        contentType: 'application/json',
        contentEncoding: 'utf-8',
        messageId: event.eventId,
        correlationId: event.correlationId,
        type: event.eventType,
        appId: 'mil-sabores-api',
        timestamp: Date.now(),
        mandatory: true,
        expiration: undefined,
      },
    );
  }

  async publishToQueue(
    queue: string,
    payload: EventEnvelope,
    options: Record<string, any> = {},
  ): Promise<void> {
    if (!this.channel) {
      throw new Error('Canal de RabbitMQ no inicializado');
    }

    await this.channel.sendToQueue(
      queue,
      Buffer.from(JSON.stringify(payload)),
      {
        persistent: true,
        contentType: 'application/json',
        contentEncoding: 'utf-8',
        messageId: payload.eventId,
        correlationId: payload.correlationId,
        type: payload.eventType,
        appId: 'mil-sabores-api',
        timestamp: Date.now(),
        ...options,
      },
    );
  }

  async consume(queue: string, handler: MessageHandler): Promise<void> {
    if (!this.connection) {
      throw new Error('Conexión de RabbitMQ no inicializada');
    }

    const channel = this.connection.createChannel({
      name: `mil-sabores-consumer-${queue}`,
      json: false,
      setup: async (ch) => {
        await ch.prefetch(this.prefetch);
      },
    });

    this.consumerChannels.push(channel);

    channel.on('error', (error) => {
      this.logger.error(`Error de canal para ${queue}: ${error}`);
    });

    await channel.waitForConnect().catch((error) => {
      this.logger.error(
        `No se pudo conectar el consumidor ${queue}; se reintentará: ${error?.message || error}`,
      );
    });

    await channel.consume(
      queue,
      (message) => {
        if (!message) return;
        void handler(message, channel).catch((error) => {
          this.logger.error(
            `Error no controlado en consumidor ${queue}: ${error?.message || error}`,
          );
        });
      },
      { prefetch: this.prefetch, noAck: false },
    );

    this.logger.log(`Consumiendo cola ${queue}`);
  }

  private async assertTopology(channel: any): Promise<void> {
    const queueArgs = this.baseQueueArgs();

    channel.on('return', (message: any) => {
      this.logger.error(
        `Mensaje no ruteado a ninguna cola: ${message?.properties?.type || 'tipo desconocido'}`,
      );
    });

    await channel.assertExchange(RABBITMQ_EXCHANGE, 'topic', { durable: true });
    await channel.assertExchange(RABBITMQ_DLX, 'topic', { durable: true });

    for (const queue of MAIN_QUEUES) {
      await channel.assertQueue(queue, {
        durable: true,
        arguments: {
          ...queueArgs,
          'x-dead-letter-exchange': RABBITMQ_DLX,
          'x-dead-letter-routing-key': dlqName(queue),
        },
      });

      const routingKeys =
        queue === EMAIL_QUEUE
          ? EMAIL_ROUTING_KEYS
          : queue === ORDER_PROCESSING_QUEUE
            ? ORDER_PROCESSING_ROUTING_KEYS
            : [];

      for (const routingKey of routingKeys) {
        await channel.bindQueue(queue, RABBITMQ_EXCHANGE, routingKey);
      }

      await channel.assertQueue(dlqName(queue), {
        durable: true,
        arguments: { ...queueArgs },
      });
      await channel.bindQueue(dlqName(queue), RABBITMQ_DLX, dlqName(queue));

      for (let attempt = 1; attempt <= RETRY_TIERS_MS.length; attempt += 1) {
        const retryQueue = retryQueueName(queue, attempt);
        await channel.assertQueue(retryQueue, {
          durable: true,
          arguments: {
            ...queueArgs,
            'x-message-ttl': retryQueueTtlMs(attempt),
            'x-dead-letter-exchange': '',
            'x-dead-letter-routing-key': queue,
          },
        });
      }
    }
  }

  private baseQueueArgs(): Record<string, any> {
    if (this.queueType === 'quorum') {
      return { 'x-queue-type': 'quorum' };
    }
    return {};
  }

  private buildUrl(): string {
    const explicit = this.config.get<string>('RABBITMQ_URL');
    if (explicit) return explicit;

    const host = this.config.get<string>('RABBITMQ_HOST', 'localhost');
    const port = this.config.get<string>('RABBITMQ_PORT', '5673');
    const user = encodeURIComponent(
      this.config.get<string>('RABBITMQ_USER', 'guest'),
    );
    const password = encodeURIComponent(
      this.config.get<string>('RABBITMQ_PASS', 'guest'),
    );
    const vhost = this.config.get<string>('RABBITMQ_VHOST', '/');
    const vhostPath =
      vhost && vhost !== '/' ? `/${encodeURIComponent(vhost)}` : '';

    return `amqp://${user}:${password}@${host}:${port}${vhostPath}`;
  }
}
