import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { NotificacionesService } from '../../notificaciones/notificaciones.service';
import { RabbitMQService } from '../rabbitmq/rabbitmq.service';
import { EMAIL_QUEUE } from '../rabbitmq/rabbitmq.constants';
import { ConsumerRunner } from './consumer-runner';

@Injectable()
export class NotificacionesConsumer implements OnModuleInit {
  private readonly logger = new Logger(NotificacionesConsumer.name);

  constructor(
    private readonly rabbit: RabbitMQService,
    private readonly runner: ConsumerRunner,
    private readonly notificaciones: NotificacionesService,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.rabbit.consume(EMAIL_QUEUE, (message, channel) =>
      this.runner.handle(EMAIL_QUEUE, message, channel, (event) =>
        this.notificaciones.procesarEvento(event),
      ),
    );
    this.logger.log(`Consumidor de correos iniciado en ${EMAIL_QUEUE}`);
  }
}
