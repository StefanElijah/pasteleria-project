export const RABBITMQ_EXCHANGE = 'mil-sabores.events';
export const RABBITMQ_DLX = 'mil-sabores.dlx';

export const EMAIL_QUEUE = 'notificaciones.email';
export const ORDER_PROCESSING_QUEUE = 'pedidos.procesamiento';

export const RETRY_TIERS_MS = [30_000, 300_000, 1_800_000] as const;
export const DEFAULT_MAX_RETRIES = 5;
export const DEFAULT_PREFETCH = 10;

export const EMAIL_ROUTING_KEYS = [
  'contacto.*',
  'pedido.*',
  'pago.*',
  'envio.*',
  'devolucion.*',
  'notificacion.*',
] as const;

export const ORDER_PROCESSING_ROUTING_KEYS = [
  'pedido.creado',
  'pago.confirmado',
  'pedido.estado_cambiado',
] as const;

export const MAIN_QUEUES = [EMAIL_QUEUE, ORDER_PROCESSING_QUEUE] as const;

export function retryQueueName(queue: string, attempt: number): string {
  const tier = Math.min(Math.max(attempt, 1), RETRY_TIERS_MS.length);
  return `${queue}.retry.${tier}`;
}

export function retryQueueTtlMs(attempt: number): number {
  const tier = Math.min(Math.max(attempt, 1), RETRY_TIERS_MS.length) - 1;
  return RETRY_TIERS_MS[tier];
}

export function dlqName(queue: string): string {
  return `${queue}.dlq`;
}
