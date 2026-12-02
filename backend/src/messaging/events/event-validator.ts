import type { EventEnvelope } from './event-envelope';

export class InvalidEventError extends Error {
  readonly permanent = true;

  constructor(message: string) {
    super(message);
    this.name = 'InvalidEventError';
  }
}

export class PermanentConsumerError extends Error {
  readonly permanent = true;

  constructor(message: string) {
    super(message);
    this.name = 'PermanentConsumerError';
  }
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

export function parseEventEnvelope(raw: Buffer | string): EventEnvelope {
  let parsed: unknown;

  try {
    parsed = JSON.parse(raw.toString());
  } catch {
    throw new InvalidEventError('El mensaje no contiene JSON válido');
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new InvalidEventError('El evento debe ser un objeto');
  }

  const value = parsed as Record<string, any>;

  if (!isNonEmptyString(value.eventId)) {
    throw new InvalidEventError('Falta eventId');
  }
  if (!isNonEmptyString(value.eventType)) {
    throw new InvalidEventError('Falta eventType');
  }
  if (!isNonEmptyString(value.aggregateType)) {
    throw new InvalidEventError('Falta aggregateType');
  }
  if (!isNonEmptyString(value.aggregateId)) {
    throw new InvalidEventError('Falta aggregateId');
  }
  if (
    !value.payload ||
    typeof value.payload !== 'object' ||
    Array.isArray(value.payload)
  ) {
    throw new InvalidEventError('El payload debe ser un objeto');
  }

  return {
    eventId: value.eventId,
    eventType: value.eventType,
    version: Number(value.version) || 1,
    occurredAt: isNonEmptyString(value.occurredAt)
      ? value.occurredAt
      : new Date().toISOString(),
    correlationId: isNonEmptyString(value.correlationId)
      ? value.correlationId
      : value.eventId,
    causationId: value.causationId ?? null,
    aggregateType: value.aggregateType,
    aggregateId: value.aggregateId,
    producer: isNonEmptyString(value.producer) ? value.producer : 'unknown',
    payload: value.payload,
  };
}
