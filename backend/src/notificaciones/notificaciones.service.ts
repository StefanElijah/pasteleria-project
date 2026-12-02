import { Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EVENT_TYPES } from '../messaging/events/event-types';
import type { EventEnvelope } from '../messaging/events/event-envelope';
import {
  EmailConfigurationError,
  EmailSendError,
  EmailService,
} from './email.service';
import { EmailRenderer } from './email-renderer';
import { NotificacionLogService } from './notificacion-log.service';

const ESTADO_LABELS: Record<string, string> = {
  PENDIENTE: 'Pendiente',
  PREPARANDO: 'En preparación',
  ENVIADO: 'Enviado',
  EN_REPARTO: 'En reparto',
  ENTREGADO: 'Entregado',
  INTENTO_FALLIDO: 'Intento de entrega fallido',
  RETRASADO: 'Retrasado',
  DEVUELTO: 'Devuelto',
  CANCELADO: 'Cancelado',
};

const ESTADO_MENSAJES: Record<string, string> = {
  PREPARANDO: 'Estamos preparando tu pedido con mucho cuidado.',
  ENVIADO: 'Tu pedido ya salió de nuestra pastelería.',
  EN_REPARTO: 'Tu pedido está en camino.',
  ENTREGADO: 'Tu pedido fue entregado. ¡Esperamos que lo disfrutes!',
  INTENTO_FALLIDO:
    'No pudimos completar la entrega. Nos pondremos en contacto para coordinar un nuevo intento.',
  RETRASADO:
    'Tu pedido presenta un retraso. Estamos trabajando para entregarlo lo antes posible.',
  DEVUELTO:
    'Tu pedido fue devuelto a la pastelería. Contáctanos para coordinar los siguientes pasos.',
  CANCELADO: 'Tu pedido fue cancelado. Si tienes dudas, contáctanos.',
};

const METODO_PAGO_LABELS: Record<string, string> = {
  TARJETA: 'Tarjeta',
  TRANSFERENCIA: 'Transferencia',
  EFECTIVO: 'Efectivo',
  PAGO_ENTREGA: 'Pago contra entrega',
};

interface EnviarNotificacionInput {
  event: EventEnvelope;
  tipo: string;
  destinatario: string;
  asunto: string;
  template: string;
  data: Record<string, any>;
  replyTo?: string;
}

@Injectable()
export class NotificacionesService {
  private readonly logger = new Logger(NotificacionesService.name);

  constructor(
    @Inject('PrismaClient') private readonly prisma: any,
    private readonly config: ConfigService,
    private readonly email: EmailService,
    private readonly renderer: EmailRenderer,
    private readonly log: NotificacionLogService,
  ) {}

  async procesarEvento(event: EventEnvelope): Promise<void> {
    switch (event.eventType) {
      case EVENT_TYPES.CONTACTO_MENSAJE_CREADO:
        return this.enviarContacto(event);
      case EVENT_TYPES.PEDIDO_CREADO:
        return this.enviarPedidoCreado(event);
      case EVENT_TYPES.PAGO_CONFIRMADO:
        return this.enviarPagoConfirmado(event);
      case EVENT_TYPES.PAGO_FALLIDO:
        return this.enviarPagoFallido(event);
      case EVENT_TYPES.PAGO_REEMBOLSADO:
        return this.enviarPagoReembolsado(event);
      case EVENT_TYPES.PEDIDO_ESTADO_CAMBIADO:
        return this.enviarPedidoEstado(event);
      case EVENT_TYPES.ENVIO_ESTADO_CAMBIADO:
        return this.enviarEnvioEstado(event);
      case EVENT_TYPES.DEVOLUCION_SOLICITADA:
        return this.enviarDevolucionSolicitada(event);
      case EVENT_TYPES.DEVOLUCION_PROCESADA:
        return this.enviarDevolucionProcesada(event);
      case EVENT_TYPES.NOTIFICACION_REINTENTAR:
        return this.reintentarNotificacion(event);
      default:
        this.logger.debug(`Evento sin plantilla de correo: ${event.eventType}`);
    }
  }

  private async enviarContacto(event: EventEnvelope): Promise<void> {
    const mensajeId = String((event.payload as any)?.mensajeId || '');
    if (!mensajeId) return;

    const mensaje = await this.prisma.mensajeContacto.findUnique({
      where: { id: mensajeId },
    });
    if (!mensaje) return;

    const frontendUrl = this.getFrontendUrl();
    const baseData = {
      nombre: mensaje.nombre,
      email: mensaje.email,
      telefono: mensaje.telefono || this.getPhone(),
      asunto: mensaje.asunto || '',
      mensaje: mensaje.mensaje,
      fecha: this.formatDateTime(mensaje.createdAt),
      enlaceAdmin: `${frontendUrl}/admin/mensajes`,
      contactoEmail: this.getContactEmail(),
      horario: this.getSchedule(),
      frontendUrl,
    };

    for (const destinatario of this.getAdminEmails()) {
      await this.enviarNotificacion({
        event,
        tipo: 'CONTACTO_ADMIN',
        destinatario,
        asunto: `Nuevo contacto: ${mensaje.asunto || mensaje.nombre}`,
        template: 'contacto-admin',
        data: baseData,
        replyTo: mensaje.email,
      });
    }

    if (this.config.get<string>('CONTACT_AUTO_REPLY', 'true') !== 'false') {
      await this.enviarNotificacion({
        event,
        tipo: 'CONTACTO_AUTORESPUESTA',
        destinatario: mensaje.email,
        asunto: 'Recibimos tu mensaje - Pastelería Mil Sabores',
        template: 'contacto-autorespuesta',
        data: baseData,
      });
    }
  }

  private async enviarPedidoCreado(event: EventEnvelope): Promise<void> {
    const pedido = await this.getPedido(event);
    if (!pedido) return;

    const enlaceCliente = this.getOrderLink(pedido);
    const clienteData = this.buildOrderData(pedido, {
      esAdmin: false,
      titulo: 'Recibimos tu pedido',
      mensajeIntro:
        'Tu reserva fue registrada correctamente. Te avisaremos cuando esté en preparación.',
      textoBoton: 'Ver mi pedido',
    });

    await this.enviarNotificacion({
      event,
      tipo: 'PEDIDO_CREADO_CLIENTE',
      destinatario: pedido.emailDestinatario,
      asunto: `Pedido ${pedido.numeroPedido} recibido`,
      template: 'pedido-creado',
      data: { ...clienteData, enlacePedido: enlaceCliente },
    });

    for (const destinatario of this.getAdminEmails()) {
      await this.enviarNotificacion({
        event,
        tipo: 'PEDIDO_CREADO_ADMIN',
        destinatario,
        asunto: `Nuevo pedido ${pedido.numeroPedido}`,
        template: 'pedido-creado',
        data: {
          ...this.buildOrderData(pedido, {
            esAdmin: true,
            titulo: 'Nuevo pedido recibido',
            mensajeIntro: 'Se registró un nuevo pedido en la tienda.',
            textoBoton: 'Ver en el panel',
          }),
          enlacePedido: `${this.getFrontendUrl()}/admin/orders/${pedido.id}`,
        },
      });
    }
  }

  private async enviarPagoConfirmado(event: EventEnvelope): Promise<void> {
    const pedido = await this.getPedido(event);
    if (!pedido) return;
    if (pedido.estadoPago !== 'PAGADO') return;

    const pago =
      pedido.pagos?.find(
        (item: any) => item.id === (event.payload as any)?.pagoId,
      ) ||
      pedido.pagos?.find((item: any) => item.estado === 'PAGADO') ||
      pedido.pagos?.[0];

    const data = {
      ...this.buildOrderData(pedido, {
        esAdmin: false,
        titulo: 'Pago confirmado',
        mensajeIntro: 'Recibimos correctamente el pago de tu pedido.',
        textoBoton: 'Ver mi pedido',
      }),
      totalFormateado: this.formatCLP(pago?.monto ?? pedido.total),
      metodoPago: this.labelMetodoPago(pedido.metodoPago),
      fechaPago: this.formatDateTime(
        pago?.pagadoEn || pedido.pagadoEn || new Date(),
      ),
      enlacePedido: this.getOrderLink(pedido),
    };

    await this.enviarNotificacion({
      event,
      tipo: 'PAGO_CONFIRMADO_CLIENTE',
      destinatario: pedido.emailDestinatario,
      asunto: `Pago confirmado - Pedido ${pedido.numeroPedido}`,
      template: 'pago-confirmado',
      data,
    });

    for (const destinatario of this.getAdminEmails()) {
      await this.enviarNotificacion({
        event,
        tipo: 'PAGO_CONFIRMADO_ADMIN',
        destinatario,
        asunto: `Pago confirmado - Pedido ${pedido.numeroPedido}`,
        template: 'pago-confirmado',
        data: {
          ...data,
          nombre: 'equipo',
          enlacePedido: `${this.getFrontendUrl()}/admin/orders/${pedido.id}`,
        },
      });
    }
  }

  private async enviarPagoFallido(event: EventEnvelope): Promise<void> {
    const pedido = await this.getPedido(event);
    if (!pedido || pedido.estadoPago === 'PAGADO') return;

    const tokenQuery = pedido.trackingToken
      ? `&token=${encodeURIComponent(pedido.trackingToken)}`
      : '';
    const enlacePago = `${this.getFrontendUrl()}/checkout/cancel?pedido=${pedido.id}&numero=${encodeURIComponent(pedido.numeroPedido)}&total=${pedido.total}${tokenQuery}`;

    const data = {
      ...this.buildOrderData(pedido, {
        esAdmin: false,
        titulo: 'No pudimos confirmar el pago',
        mensajeIntro: 'El pago de tu pedido no se completó.',
        textoBoton: 'Reintentar pago',
      }),
      totalFormateado: this.formatCLP(pedido.total),
      enlacePago,
    };

    await this.enviarNotificacion({
      event,
      tipo: 'PAGO_FALLIDO_CLIENTE',
      destinatario: pedido.emailDestinatario,
      asunto: `Pago pendiente - Pedido ${pedido.numeroPedido}`,
      template: 'pago-fallido',
      data,
    });

    for (const destinatario of this.getAdminEmails()) {
      await this.enviarNotificacion({
        event,
        tipo: 'PAGO_FALLIDO_ADMIN',
        destinatario,
        asunto: `Pago fallido - Pedido ${pedido.numeroPedido}`,
        template: 'pago-fallido',
        data: {
          ...data,
          nombre: 'equipo',
          enlacePago: `${this.getFrontendUrl()}/admin/orders/${pedido.id}`,
        },
      });
    }
  }

  private async enviarPagoReembolsado(event: EventEnvelope): Promise<void> {
    const pedido = await this.getPedido(event);
    if (!pedido) return;

    await this.enviarNotificacion({
      event,
      tipo: 'PAGO_REEMBOLSADO_CLIENTE',
      destinatario: pedido.emailDestinatario,
      asunto: `Reembolso procesado - Pedido ${pedido.numeroPedido}`,
      template: 'devolucion-procesada',
      data: {
        ...this.buildOrderData(pedido, {
          esAdmin: false,
          titulo: 'Reembolso procesado',
          mensajeIntro: 'El reembolso de tu pedido fue procesado.',
          textoBoton: 'Ver mi pedido',
        }),
        montoFormateado: this.formatCLP(pedido.total),
        puntosReintegrados: '',
      },
    });
  }

  private async enviarPedidoEstado(event: EventEnvelope): Promise<void> {
    const pedido = await this.getPedido(event);
    if (!pedido) return;

    const estadoNuevo = String((event.payload as any)?.estadoNuevo || '');
    if (!estadoNuevo || pedido.estado !== estadoNuevo) {
      return;
    }

    await this.enviarNotificacion({
      event,
      tipo: 'PEDIDO_ESTADO_CLIENTE',
      destinatario: pedido.emailDestinatario,
      asunto: `Tu pedido ${pedido.numeroPedido} está ${ESTADO_LABELS[estadoNuevo] || estadoNuevo}`,
      template: 'pedido-estado',
      data: {
        ...this.buildOrderData(pedido, {
          esAdmin: false,
          titulo: 'Actualización de tu pedido',
          mensajeIntro: ESTADO_MENSAJES[estadoNuevo] || '',
          textoBoton: 'Ver mi pedido',
        }),
        estadoLabel: ESTADO_LABELS[estadoNuevo] || estadoNuevo,
        mensajeEstado: ESTADO_MENSAJES[estadoNuevo] || '',
        fecha: this.formatDateTime(event.occurredAt),
      },
    });
  }

  private async enviarEnvioEstado(event: EventEnvelope): Promise<void> {
    const envioId = String((event.payload as any)?.envioId || '');
    if (!envioId) return;

    const envio = await this.prisma.envio.findUnique({
      where: { id: envioId },
      include: {
        pedido: {
          include: {
            items: true,
            direccion: {
              include: { comuna: { include: { region: true } }, ciudad: true },
            },
          },
        },
      },
    });
    if (!envio) return;

    const estadoNuevo = String((event.payload as any)?.estadoNuevo || '');
    if (!estadoNuevo || envio.estadoEnvio !== estadoNuevo) return;

    const pedido = envio.pedido;

    await this.enviarNotificacion({
      event,
      tipo: 'ENVIO_ESTADO_CLIENTE',
      destinatario: pedido.emailDestinatario,
      asunto: `Actualización de envío - Pedido ${pedido.numeroPedido}`,
      template: 'envio-estado',
      data: {
        ...this.buildOrderData(pedido, {
          esAdmin: false,
          titulo: 'Actualización de envío',
          mensajeIntro: 'El envío de tu pedido se actualizó.',
          textoBoton: 'Seguir mi pedido',
        }),
        estadoLabel: ESTADO_LABELS[estadoNuevo] || estadoNuevo,
        tracking: envio.numeroTracking || '',
        empresa: envio.empresaLogistica || '',
        fechaEntrega: this.formatDate(envio.fechaEstimadaEntrega),
        enlacePedido: this.getOrderLink(pedido),
      },
    });
  }

  private async enviarDevolucionSolicitada(
    event: EventEnvelope,
  ): Promise<void> {
    const devolucionId = String((event.payload as any)?.devolucionId || '');
    if (!devolucionId) return;

    const devolucion = await this.prisma.devolucion.findUnique({
      where: { id: devolucionId },
      include: {
        items: { include: { itemPedido: true } },
        pedido: {
          include: {
            items: true,
            direccion: {
              include: { comuna: { include: { region: true } }, ciudad: true },
            },
          },
        },
      },
    });
    if (!devolucion) return;

    const pedido = devolucion.pedido;
    const items = devolucion.items
      .map(
        (item: any) =>
          `${item.cantidad}× ${item.itemPedido?.nombre || 'Producto'}`,
      )
      .join(', ');
    const data = {
      ...this.buildOrderData(pedido, {
        esAdmin: false,
        titulo: 'Solicitud de devolución recibida',
        mensajeIntro: 'Recibimos tu solicitud de devolución.',
        textoBoton: 'Ver mi pedido',
      }),
      motivo: devolucion.motivo || '',
      items,
      enlacePedido: this.getOrderLink(pedido),
    };

    await this.enviarNotificacion({
      event,
      tipo: 'DEVOLUCION_SOLICITADA_CLIENTE',
      destinatario: pedido.emailDestinatario,
      asunto: `Devolución solicitada - Pedido ${pedido.numeroPedido}`,
      template: 'devolucion-solicitada',
      data,
    });

    for (const destinatario of this.getAdminEmails()) {
      await this.enviarNotificacion({
        event,
        tipo: 'DEVOLUCION_SOLICITADA_ADMIN',
        destinatario,
        asunto: `Nueva devolución - Pedido ${pedido.numeroPedido}`,
        template: 'devolucion-solicitada',
        data: {
          ...data,
          nombre: 'equipo',
          enlacePedido: `${this.getFrontendUrl()}/admin/devoluciones`,
        },
      });
    }
  }

  private async enviarDevolucionProcesada(event: EventEnvelope): Promise<void> {
    const devolucionId = String((event.payload as any)?.devolucionId || '');
    if (!devolucionId) return;

    const devolucion = await this.prisma.devolucion.findUnique({
      where: { id: devolucionId },
      include: {
        items: { include: { itemPedido: true } },
        pedido: {
          include: {
            items: true,
            direccion: {
              include: { comuna: { include: { region: true } }, ciudad: true },
            },
          },
        },
      },
    });
    if (!devolucion) return;

    const pedido = devolucion.pedido;

    await this.enviarNotificacion({
      event,
      tipo: 'DEVOLUCION_PROCESADA_CLIENTE',
      destinatario: pedido.emailDestinatario,
      asunto: `Devolución procesada - Pedido ${pedido.numeroPedido}`,
      template: 'devolucion-procesada',
      data: {
        ...this.buildOrderData(pedido, {
          esAdmin: false,
          titulo: 'Devolución procesada',
          mensajeIntro: 'La devolución de tu pedido fue procesada.',
          textoBoton: 'Ver mi pedido',
        }),
        montoFormateado: this.formatCLP(devolucion.montoReembolsado),
        puntosReintegrados: devolucion.puntosReintegrados || '',
      },
    });
  }

  private async reintentarNotificacion(event: EventEnvelope): Promise<void> {
    const notificacionId = String((event.payload as any)?.notificacionId || '');
    if (!notificacionId) return;

    const notificacion = await this.prisma.notificacion.findUnique({
      where: { id: notificacionId },
    });
    if (!notificacion || notificacion.estado === 'ENVIADA') return;

    const original: EventEnvelope = {
      ...event,
      eventId: notificacion.eventId,
      eventType: notificacion.eventType,
      occurredAt: new Date(notificacion.createdAt).toISOString(),
      correlationId: notificacion.eventId,
      aggregateType: notificacion.aggregateType,
      aggregateId: notificacion.aggregateId,
      payload: notificacion.payload,
    };

    await this.procesarEvento(original);
  }

  private async enviarNotificacion(
    input: EnviarNotificacionInput,
  ): Promise<void> {
    if (!input.destinatario || !input.destinatario.includes('@')) {
      this.logger.warn(
        `Notificación ${input.tipo} sin destinatario válido; se omite`,
      );
      return;
    }

    const { notificacion, reclamada } = await this.log.crearOReclamar({
      eventId: input.event.eventId,
      eventType: input.event.eventType,
      tipo: input.tipo,
      aggregateType: input.event.aggregateType,
      aggregateId: input.event.aggregateId,
      destinatario: input.destinatario,
      asunto: input.asunto,
      payload: input.event.payload as Record<string, unknown>,
    });

    if (!reclamada) return;

    try {
      const rendered = this.renderer.render(input.template, input.data);
      const providerMessageId = await this.email.send({
        to: input.destinatario,
        subject: input.asunto,
        html: rendered.html,
        text: rendered.text,
        replyTo: input.replyTo,
        messageId: `<${input.event.eventId}.${this.slug(input.tipo)}@milsabores.cl>`,
      });

      await this.log.marcarEnviada(notificacion.id, providerMessageId);
    } catch (error: any) {
      const message = error?.message || 'Error enviando correo';
      await this.log.marcarFallida(notificacion.id, message);

      if (
        error instanceof EmailConfigurationError ||
        (error instanceof EmailSendError && error.permanent)
      ) {
        this.logger.error(
          `Correo ${input.tipo} a ${input.destinatario} falló de forma permanente: ${message}`,
        );
        return;
      }

      throw error;
    }
  }

  private async getPedido(event: EventEnvelope): Promise<any | null> {
    const pedidoId = String((event.payload as any)?.pedidoId || '');
    if (!pedidoId) return null;

    return this.prisma.pedido.findUnique({
      where: { id: pedidoId },
      include: {
        items: true,
        direccion: {
          include: {
            comuna: { include: { region: true } },
            ciudad: true,
          },
        },
        envio: true,
        pagos: { orderBy: { createdAt: 'desc' } },
      },
    });
  }

  private buildOrderData(
    pedido: any,
    options: {
      esAdmin: boolean;
      titulo: string;
      mensajeIntro: string;
      textoBoton: string;
    },
  ): Record<string, any> {
    const nombre = options.esAdmin
      ? 'equipo'
      : `${pedido.primerNombreDestinatario} ${pedido.primerApellidoDestinatario}`.trim();

    return {
      nombre,
      titulo: options.titulo,
      mensajeIntro: options.mensajeIntro,
      textoBoton: options.textoBoton,
      numeroPedido: pedido.numeroPedido,
      fecha: this.formatDateTime(pedido.createdAt),
      items: (pedido.items || []).map((item: any) => ({
        nombre: item.nombre,
        cantidad: item.cantidad,
        totalFormateado: this.formatCLP(item.total),
      })),
      subtotalFormateado: this.formatCLP(pedido.subtotal),
      costoEnvioFormateado: this.formatCLP(pedido.costoEnvio),
      totalFormateadoPedido: this.formatCLP(pedido.total),
      metodoPago: this.labelMetodoPago(pedido.metodoPago),
      direccion: this.formatAddress(pedido.direccion),
      fechaEntrega: this.formatDate(
        pedido.envio?.fechaEstimadaEntrega ||
          new Date(
            new Date(pedido.createdAt).getTime() + 3 * 24 * 60 * 60 * 1000,
          ),
      ),
      enlacePedido: this.getOrderLink(pedido),
      contactoEmail: this.getContactEmail(),
      telefono: this.getPhone(),
      frontendUrl: this.getFrontendUrl(),
    };
  }

  private formatAddress(direccion: any): string {
    if (!direccion) return 'Retiro en tienda';
    const comuna = direccion.comuna?.nombre || '';
    const ciudad = direccion.ciudad?.nombre || comuna;
    const region = direccion.comuna?.region?.nombre || '';
    const parts = [
      `${direccion.calle || ''} ${direccion.numero || ''}`.trim(),
      ciudad,
      region,
    ].filter(Boolean);
    return parts.join(', ');
  }

  private getOrderLink(pedido: any): string {
    const frontendUrl = this.getFrontendUrl();
    if (pedido.usuarioId) {
      return `${frontendUrl}/account/orders/${pedido.id}`;
    }
    if (pedido.trackingToken) {
      return `${frontendUrl}/orders/track/${pedido.trackingToken}`;
    }
    return `${frontendUrl}/orders`;
  }

  private labelMetodoPago(metodo: string): string {
    return METODO_PAGO_LABELS[metodo] || metodo;
  }

  private getAdminEmails(): string[] {
    const raw =
      this.config.get<string>('ADMIN_EMAILS') ||
      this.config.get<string>('CONTACT_EMAIL_TO') ||
      this.getContactEmail();
    return raw
      .split(',')
      .map((email) => email.trim())
      .filter(Boolean);
  }

  private getContactEmail(): string {
    return this.config.get<string>(
      'CONTACT_EMAIL_TO',
      'contacto@milsabores.cl',
    );
  }

  private getPhone(): string {
    return this.config.get<string>('CONTACT_PHONE', '+56 9 1234 5678');
  }

  private getSchedule(): string {
    return this.config.get<string>(
      'CONTACT_SCHEDULE',
      'Lunes a Sábado: 9:00 - 21:00 hrs',
    );
  }

  private getFrontendUrl(): string {
    const raw =
      this.config.get<string>('FRONTEND_URL') || 'http://localhost:3000';
    return raw.split(',')[0].trim().replace(/\/$/, '');
  }

  private formatCLP(value: number | null | undefined): string {
    return `$${Number(value || 0).toLocaleString('es-CL')}`;
  }

  private formatDate(value: Date | string): string {
    return new Date(value).toLocaleDateString('es-CL', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
      timeZone: 'America/Santiago',
    });
  }

  private formatDateTime(value: Date | string): string {
    return new Date(value).toLocaleString('es-CL', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'America/Santiago',
    });
  }

  private slug(value: string): string {
    return value.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  }
}
