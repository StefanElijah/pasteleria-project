import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { OutboxService } from '../messaging/outbox/outbox.service';
import { EVENT_TYPES } from '../messaging/events/event-types';

export interface CrearNotificacionInput {
  eventId: string;
  eventType: string;
  tipo: string;
  aggregateType: string;
  aggregateId: string;
  destinatario: string;
  asunto: string;
  payload: Record<string, unknown>;
}

@Injectable()
export class NotificacionLogService {
  constructor(
    @Inject('PrismaClient') private readonly prisma: any,
    private readonly outbox: OutboxService,
  ) {}

  async crearOReclamar(input: CrearNotificacionInput): Promise<{
    notificacion: any;
    reclamada: boolean;
  }> {
    const where = {
      eventId_tipo_destinatario: {
        eventId: input.eventId,
        tipo: input.tipo,
        destinatario: input.destinatario,
      },
    };

    let notificacion = await this.prisma.notificacion.findUnique({ where });

    if (!notificacion) {
      try {
        notificacion = await this.prisma.notificacion.create({
          data: {
            eventId: input.eventId,
            eventType: input.eventType,
            tipo: input.tipo,
            aggregateType: input.aggregateType,
            aggregateId: input.aggregateId,
            destinatario: input.destinatario,
            asunto: input.asunto,
            payload: input.payload as any,
            estado: 'PENDIENTE',
          },
        });
      } catch (error: any) {
        if (error?.code !== 'P2002') throw error;
        notificacion = await this.prisma.notificacion.findUnique({ where });
      }
    }

    if (!notificacion) {
      throw new Error('No se pudo crear ni recuperar la notificación');
    }

    if (notificacion.estado === 'ENVIADA') {
      return { notificacion, reclamada: false };
    }

    const sendingForMs =
      Date.now() - new Date(notificacion.updatedAt).getTime();
    if (notificacion.estado === 'ENVIANDO' && sendingForMs < 5 * 60 * 1000) {
      return { notificacion, reclamada: false };
    }

    const claimed = await this.prisma.notificacion.updateMany({
      where: {
        id: notificacion.id,
        estado: notificacion.estado,
      },
      data: {
        estado: 'ENVIANDO',
        intentos: { increment: 1 },
        error: null,
      },
    });

    if (!claimed.count) {
      return { notificacion, reclamada: false };
    }

    notificacion = await this.prisma.notificacion.findUnique({
      where: { id: notificacion.id },
    });

    return { notificacion, reclamada: true };
  }

  async marcarEnviada(id: string, providerMessageId?: string): Promise<void> {
    await this.prisma.notificacion.update({
      where: { id },
      data: {
        estado: 'ENVIADA',
        enviadaEn: new Date(),
        providerMessageId: providerMessageId || null,
        error: null,
      },
    });
  }

  async marcarFallida(id: string, error: string): Promise<void> {
    await this.prisma.notificacion.update({
      where: { id },
      data: {
        estado: 'FALLIDA',
        error: error.slice(0, 2000),
      },
    });
  }

  async findAll(query: {
    estado?: string;
    tipo?: string;
    q?: string;
    page?: number;
    limit?: number;
  }) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));
    const where: any = {};

    if (query.estado) where.estado = query.estado;
    if (query.tipo) where.tipo = query.tipo;
    if (query.q) {
      where.OR = [
        { destinatario: { contains: query.q, mode: 'insensitive' } },
        { asunto: { contains: query.q, mode: 'insensitive' } },
        { eventType: { contains: query.q, mode: 'insensitive' } },
      ];
    }

    const [items, total] = await Promise.all([
      this.prisma.notificacion.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.notificacion.count({ where }),
    ]);

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findOne(id: string) {
    const notificacion = await this.prisma.notificacion.findUnique({
      where: { id },
    });
    if (!notificacion) {
      throw new NotFoundException('Notificación no encontrada');
    }
    return notificacion;
  }

  async reintentar(id: string) {
    const notificacion = await this.findOne(id);

    if (notificacion.estado === 'ENVIADA') {
      throw new BadRequestException('La notificación ya fue enviada');
    }

    return this.prisma.$transaction(async (tx: any) => {
      return this.outbox.enqueue(tx, {
        eventType: EVENT_TYPES.NOTIFICACION_REINTENTAR,
        aggregateType: 'Notificacion',
        aggregateId: notificacion.id,
        payload: { notificacionId: notificacion.id },
      });
    });
  }

  async getStats() {
    const groups = await this.prisma.notificacion.groupBy({
      by: ['estado'],
      _count: { _all: true },
    });

    const counts: Record<string, number> = {};
    for (const group of groups) {
      counts[group.estado] = group._count._all;
    }

    return {
      total: Object.values(counts).reduce((sum, value) => sum + value, 0),
      porEstado: {
        PENDIENTE: counts.PENDIENTE || 0,
        ENVIANDO: counts.ENVIANDO || 0,
        ENVIADA: counts.ENVIADA || 0,
        FALLIDA: counts.FALLIDA || 0,
      },
    };
  }
}
