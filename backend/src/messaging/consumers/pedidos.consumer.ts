import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { PedidosProcesamientoService } from '../../pedidos-procesamiento/pedidos-procesamiento.service';
import { RabbitMQService } from '../rabbitmq/rabbitmq.service';
import { ORDER_PROCESSING_QUEUE } from '../rabbitmq/rabbitmq.constants';
import { ConsumerRunner } from './consumer-runner';

@Injectable()
export class PedidosConsumer implements OnModuleInit {
  private readonly logger = new Logger(PedidosConsumer.name);

  constructor(
    private readonly rabbit: RabbitMQService,
    private readonly runner: ConsumerRunner,
    private readonly pedidos: PedidosProcesamientoService,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.rabbit.consume(ORDER_PROCESSING_QUEUE, (message, channel) =>
      this.runner.handle(ORDER_PROCESSING_QUEUE, message, channel, (event) =>
        this.pedidos.procesar(event),
      ),
    );
    this.logger.log(
      `Consumidor de procesamiento de pedidos iniciado en ${ORDER_PROCESSING_QUEUE}`,
    );
  }
}
