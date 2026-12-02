export const EVENT_TYPES = {
  CONTACTO_MENSAJE_CREADO: 'contacto.mensaje_creado',
  PEDIDO_CREADO: 'pedido.creado',
  PEDIDO_ESTADO_CAMBIADO: 'pedido.estado_cambiado',
  PAGO_CONFIRMADO: 'pago.confirmado',
  PAGO_FALLIDO: 'pago.fallido',
  PAGO_REEMBOLSADO: 'pago.reembolsado',
  ENVIO_ESTADO_CAMBIADO: 'envio.estado_cambiado',
  DEVOLUCION_SOLICITADA: 'devolucion.solicitada',
  DEVOLUCION_PROCESADA: 'devolucion.procesada',
  NOTIFICACION_REINTENTAR: 'notificacion.reintentar',
} as const;

export type EventType = (typeof EVENT_TYPES)[keyof typeof EVENT_TYPES];

export const EVENT_TYPE_VALUES = Object.values(EVENT_TYPES);

export function isEventType(value: string): value is EventType {
  return (EVENT_TYPE_VALUES as string[]).includes(value);
}
