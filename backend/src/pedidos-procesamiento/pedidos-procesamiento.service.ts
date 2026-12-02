import { Inject, Injectable, Logger } from '@nestjs/common';
import type Redis from 'ioredis';
import { EVENT_TYPES } from '../messaging/events/event-types';
import type { EventEnvelope } from '../messaging/events/event-envelope';

const CONSUMER_NAME = 'pedidos-procesamiento';

@Injectable()
export class PedidosProcesamientoService {
  private readonly logger = new Logger(PedidosProcesamientoService.name);

  constructor(
    @Inject('PrismaClient') private readonly prisma: any,
    @Inject('REDIS_CLIENT') private readonly redis: Redis,
  ) {}

  async procesar(event: EventEnvelope): Promise<void> {
    const alreadyProcessed = await this.prisma.eventoProcesado.findUnique({
      where: {
        consumer_eventId: {
          consumer: CONSUMER_NAME,
          eventId: event.eventId,
        },
      },
    });

    if (alreadyProcessed) return;

    switch (event.eventType) {
      case EVENT_TYPES.PEDIDO_CREADO:
      case EVENT_TYPES.PAGO_CONFIRMADO: {
        const cartId = (event.payload as any)?.cartId;
        if (cartId) {
          await this.clearCart(cartId);
        }
        await this.invalidateStatsCache();
        break;
      }
      case EVENT_TYPES.PEDIDO_ESTADO_CAMBIADO:
        await this.invalidateStatsCache();
        break;
      default:
        this.logger.debug(`Evento sin procesamiento: ${event.eventType}`);
    }

    try {
      await this.prisma.eventoProcesado.create({
        data: {
          consumer: CONSUMER_NAME,
          eventId: event.eventId,
        },
      });
    } catch (error: any) {
      if (error?.code !== 'P2002') throw error;
    }
  }

  private async clearCart(cartId: string): Promise<void> {
    try {
      await this.redis.del(`cart:${cartId}`);
    } catch (error: any) {
      this.logger.warn(
        `No se pudo vaciar el carrito ${cartId}: ${error?.message || error}`,
      );
    }
  }

  private async invalidateStatsCache(): Promise<void> {
    try {
      await this.redis.del('stats:dashboard');
    } catch (error: any) {
      this.logger.warn(
        `No se pudo invalidar la caché de estadísticas: ${error?.message || error}`,
      );
    }
  }
}
