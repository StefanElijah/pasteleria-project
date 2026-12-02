import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { EstadoMensajeContacto } from '@prisma/client';
import { OutboxService } from '../../messaging/outbox/outbox.service';
import { EVENT_TYPES } from '../../messaging/events/event-types';
import { CreateMensajeContactoDto } from './dto/create-mensaje-contacto.dto';
import { UpdateMensajeContactoDto } from './dto/update-mensaje-contacto.dto';

@Injectable()
export class ContactoService {
  constructor(
    @Inject('PrismaClient') private readonly prisma: any,
    private readonly outbox: OutboxService,
  ) {}

  async crear(
    dto: CreateMensajeContactoDto,
    meta: { idempotencyKey?: string; ip?: string },
  ) {
    if (dto.website?.trim()) {
      return { id: null, mensaje: 'Mensaje recibido' };
    }

    const idempotencyKey = meta.idempotencyKey?.trim() || undefined;
    if (idempotencyKey) {
      const existente = await this.prisma.mensajeContacto.findUnique({
        where: { idempotencyKey },
      });
      if (existente) {
        return {
          id: existente.id,
          mensaje: 'Mensaje recibido',
          duplicado: true,
        };
      }
    }

    const data = {
      nombre: dto.nombre.trim(),
      email: dto.email.trim().toLowerCase(),
      telefono: dto.telefono?.trim() || null,
      asunto: dto.asunto?.trim() || null,
      mensaje: dto.mensaje.trim(),
      idempotencyKey,
      ip: meta.ip || null,
    };

    try {
      const mensaje = await this.prisma.$transaction(async (tx: any) => {
        const creado = await tx.mensajeContacto.create({ data });

        await this.outbox.enqueue(tx, {
          eventType: EVENT_TYPES.CONTACTO_MENSAJE_CREADO,
          aggregateType: 'MensajeContacto',
          aggregateId: creado.id,
          payload: { mensajeId: creado.id },
        });

        return creado;
      });

      return {
        id: mensaje.id,
        mensaje: 'Mensaje recibido. Te responderemos a la brevedad.',
      };
    } catch (error: any) {
      if (error?.code === 'P2002' && idempotencyKey) {
        const existente = await this.prisma.mensajeContacto.findUnique({
          where: { idempotencyKey },
        });
        if (existente) {
          return {
            id: existente.id,
            mensaje: 'Mensaje recibido',
            duplicado: true,
          };
        }
      }
      throw error;
    }
  }

  async findAll(query: {
    estado?: string;
    q?: string;
    page?: number;
    limit?: number;
  }) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));
    const where: any = {};

    if (query.estado) {
      if (
        !Object.values(EstadoMensajeContacto).includes(
          query.estado as EstadoMensajeContacto,
        )
      ) {
        throw new BadRequestException('Estado de mensaje inválido');
      }
      where.estado = query.estado;
    }

    if (query.q) {
      where.OR = [
        { nombre: { contains: query.q, mode: 'insensitive' } },
        { email: { contains: query.q, mode: 'insensitive' } },
        { asunto: { contains: query.q, mode: 'insensitive' } },
        { mensaje: { contains: query.q, mode: 'insensitive' } },
      ];
    }

    const [items, total] = await Promise.all([
      this.prisma.mensajeContacto.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.mensajeContacto.count({ where }),
    ]);

    const ids = items.map((item: any) => item.id);
    const notificaciones = ids.length
      ? await this.prisma.notificacion.findMany({
          where: {
            aggregateType: 'MensajeContacto',
            aggregateId: { in: ids },
          },
          orderBy: { createdAt: 'desc' },
        })
      : [];

    const notificacionesPorMensaje = new Map<string, any[]>();
    for (const notificacion of notificaciones) {
      const list = notificacionesPorMensaje.get(notificacion.aggregateId) || [];
      list.push(notificacion);
      notificacionesPorMensaje.set(notificacion.aggregateId, list);
    }

    return {
      items: items.map((item: any) => ({
        ...item,
        notificaciones: notificacionesPorMensaje.get(item.id) || [],
      })),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findOne(id: string) {
    const mensaje = await this.prisma.mensajeContacto.findUnique({
      where: { id },
    });
    if (!mensaje) throw new NotFoundException('Mensaje no encontrado');

    const notificaciones = await this.prisma.notificacion.findMany({
      where: { aggregateType: 'MensajeContacto', aggregateId: id },
      orderBy: { createdAt: 'desc' },
    });

    return { ...mensaje, notificaciones };
  }

  async update(id: string, dto: UpdateMensajeContactoDto) {
    await this.findOne(id);

    const data: any = {};
    if (dto.estado !== undefined) {
      data.estado = dto.estado;
      if (dto.estado === 'RESPONDIDO') {
        data.respondidoEn = new Date();
      }
    }
    if (dto.notaInterna !== undefined) {
      data.notaInterna = dto.notaInterna?.trim() || null;
    }

    return this.prisma.mensajeContacto.update({ where: { id }, data });
  }

  async remove(id: string) {
    await this.findOne(id);

    await this.prisma.$transaction(async (tx: any) => {
      await tx.notificacion.deleteMany({
        where: { aggregateType: 'MensajeContacto', aggregateId: id },
      });
      await tx.mensajeContacto.delete({ where: { id } });
    });

    return { message: 'Mensaje eliminado' };
  }

  async estadisticas() {
    const groups = await this.prisma.mensajeContacto.groupBy({
      by: ['estado'],
      _count: { _all: true },
    });

    const counts: Record<string, number> = {};
    for (const group of groups) {
      counts[group.estado] = group._count._all;
    }

    const notificacionesFallidas = await this.prisma.notificacion.count({
      where: {
        aggregateType: 'MensajeContacto',
        estado: 'FALLIDA',
      },
    });

    return {
      total: Object.values(counts).reduce((sum, value) => sum + value, 0),
      porEstado: {
        NUEVO: counts.NUEVO || 0,
        LEIDO: counts.LEIDO || 0,
        RESPONDIDO: counts.RESPONDIDO || 0,
        ARCHIVADO: counts.ARCHIVADO || 0,
      },
      notificacionesFallidas,
    };
  }

  async reintentarNotificacion(id: string) {
    await this.findOne(id);

    const notificaciones = await this.prisma.notificacion.findMany({
      where: {
        aggregateType: 'MensajeContacto',
        aggregateId: id,
        estado: { in: ['PENDIENTE', 'FALLIDA'] },
      },
    });

    if (!notificaciones.length) {
      throw new BadRequestException(
        'No hay notificaciones pendientes o fallidas para reintentar',
      );
    }

    await this.prisma.$transaction(async (tx: any) => {
      for (const notificacion of notificaciones) {
        await this.outbox.enqueue(tx, {
          eventType: EVENT_TYPES.NOTIFICACION_REINTENTAR,
          aggregateType: 'Notificacion',
          aggregateId: notificacion.id,
          payload: { notificacionId: notificacion.id },
        });
      }
    });

    return {
      message: 'Reintento encolado',
      cantidad: notificaciones.length,
    };
  }
}
