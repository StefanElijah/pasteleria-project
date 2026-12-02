import { randomUUID } from 'crypto';
import type { EventType } from './event-types';

export interface EventEnvelope<T = Record<string, unknown>> {
  eventId: string;
  eventType: EventType | string;
  version: number;
  occurredAt: string;
  correlationId: string;
  causationId?: string | null;
  aggregateType: string;
  aggregateId: string;
  producer: string;
  payload: T;
}

export interface CreateEventInput<T = Record<string, unknown>> {
  eventType: EventType | string;
  aggregateType: string;
  aggregateId: string;
  payload: T;
  correlationId?: string;
  causationId?: string;
  eventId?: string;
  occurredAt?: Date;
  version?: number;
}

export function createEventEnvelope<T = Record<string, unknown>>(
  input: CreateEventInput<T>,
): EventEnvelope<T> {
  return {
    eventId: input.eventId ?? randomUUID(),
    eventType: input.eventType,
    version: input.version ?? 1,
    occurredAt: (input.occurredAt ?? new Date()).toISOString(),
    correlationId: input.correlationId ?? randomUUID(),
    causationId: input.causationId ?? null,
    aggregateType: input.aggregateType,
    aggregateId: input.aggregateId,
    producer: 'mil-sabores-api',
    payload: input.payload,
  };
}
