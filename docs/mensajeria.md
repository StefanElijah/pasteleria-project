# Mensajería asíncrona con RabbitMQ

Este documento describe el flujo de contacto, notificaciones por correo y
procesamiento de pedidos implementado con RabbitMQ, outbox transaccional y un
worker separado.

## Arquitectura

```text
API (NestJS)
  └── HTTP request
        └── transacción PostgreSQL
              ├── pedido / mensaje / pago
              └── OutboxEvent

Worker (NestJS)
  ├── Outbox Relay ──> RabbitMQ (mil-sabores.events)
  ├── Consumidor de correos
  └── Consumidor de procesamiento de pedidos

RabbitMQ
  ├── notificaciones.email
  ├── notificaciones.email.retry.1/2/3
  ├── notificaciones.email.dlq
  ├── pedidos.procesamiento
  ├── pedidos.procesamiento.retry.1/2/3
  └── pedidos.procesamiento.dlq
```

- **API**: nunca envía correos. Solo guarda datos y eventos.
- **Worker**: publica el outbox y ejecuta los consumidores.
- **PostgreSQL**: fuente de verdad. Guarda el outbox, notificaciones y eventos
  procesados.
- **Redis**: carrito, borradores y caché. No se usa como cola durable.

## Arranque en desarrollo

1. Levantar servicios:

```bash
docker compose up -d --build backend worker mailhog frontend
```

MailHog es solo para desarrollo. La bandeja de prueba está en
[http://localhost:8025](http://localhost:8025). En producción se debe retirar el
servicio `mailhog` y configurar un SMTP real.

2. Configurar `backend/.env`:

```env
SMTP_HOST=mailhog
SMTP_PORT=1025
SMTP_SECURE=false
SMTP_FROM="Pastelería Mil Sabores <contacto@milsabores.cl>"
CONTACT_EMAIL_TO=contacto@milsabores.cl
ADMIN_EMAILS=contacto@milsabores.cl
```

Para producción, reemplazar por el SMTP real y no levantar MailHog.

3. Verificar:

```bash
curl http://localhost:3001/api/health
```

Debe devolver `status: "ok"` con `database`, `redis`, `rabbitmq` y `email`
configurados.

## Flujo de contacto

1. `POST /api/contacto` valida el formulario, guarda `MensajeContacto` y crea el
   evento `contacto.mensaje_creado` en el outbox, todo en una transacción.
2. El worker publica el evento.
3. El consumidor envía:
   - Correo interno a `ADMIN_EMAILS`.
   - Auto-respuesta al cliente si `CONTACT_AUTO_REPLY=true`.
4. Si el correo falla, el mensaje de RabbitMQ se reintenta con backoff.
5. Si se agotan los reintentos, va a la DLQ y el admin puede reintentarlo desde
   `/admin/mensajes` o `/admin/notificaciones`.

El formulario envía `Idempotency-Key` para que un doble clic o un reintento de
red no duplique el mensaje.

## Eventos implementados

| Evento | Origen | Correos |
|---|---|---|
| `contacto.mensaje_creado` | Contacto | Admin + auto-respuesta |
| `pedido.creado` | `OrdersService.create` | Cliente + admin |
| `pedido.estado_cambiado` | `OrdersService.updateStatus` | Cliente |
| `pago.confirmado` | Stripe webhook / `markPaid` | Cliente + admin |
| `pago.fallido` | Stripe webhook / `markFailed` | Cliente + admin |
| `pago.reembolsado` | Stripe refund | Cliente |
| `envio.estado_cambiado` | `EnviosService.updateEstado` | Cliente |
| `devolucion.solicitada` | `DevolucionesService.solicitar` | Cliente + admin |
| `devolucion.procesada` | `DevolucionesService.procesar` | Cliente |
| `notificacion.reintentar` | Panel admin | Reintento puntual |

## Garantías y límites

- Outbox transaccional: no se pierde un evento si RabbitMQ está caído.
- Publisher confirms y mensajes persistentes.
- Colas quorum en producción (requiere RabbitMQ 3.8+; el compose usa 3.13).
- Consumo manual con ack, prefetch configurable y reintentos.
- Idempotencia por `(eventId, tipo, destinatario)` en `notificaciones` y por
  `(consumer, eventId)` en `eventos_procesados`.
- Entrega de correo **at-least-once**: un fallo extremo entre el envío SMTP y el
  guardado del estado puede producir un duplicado excepcional.
- Los eventos de estado obsoletos se descartan comparando el estado actual del
  pedido antes de enviar.

## Operación

### Ver colas

```bash
docker exec pasteleria-project-rabbitmq rabbitmqctl list_queues name messages_ready messages_unacknowledged consumers
```

Panel de administración de RabbitMQ:
[http://localhost:15673](http://localhost:15673) (usuario/clave de `.env`).

### Reintentar una notificación

Desde `/admin/notificaciones` o `/admin/mensajes`. El reintento vuelve a
encolar el evento original; las notificaciones ya enviadas se omiten.

### Ver notificaciones y errores

```sql
select id, tipo, estado, intentos, destinatario, error
from notificaciones
order by "createdAt" desc
limit 20;
```

### Ver el outbox

```sql
select id, "eventType", status, attempts, "lastError", "availableAt"
from outbox_events
order by "createdAt" desc
limit 20;
```

### Reencolar o limpiar la DLQ

Desde el panel de RabbitMQ o con el script:

```bash
pnpm --dir backend messaging:replay-dlq notificaciones.email.dlq
pnpm --dir backend messaging:replay-dlq pedidos.procesamiento.dlq
```

Para descartar los mensajes:

```bash
docker exec pasteleria-project-rabbitmq rabbitmqctl purge_queue notificaciones.email.dlq
docker exec pasteleria-project-rabbitmq rabbitmqctl purge_queue pedidos.procesamiento.dlq
```

Antes de purgar, revisar el motivo en los logs del worker.

### Escalar workers

```bash
docker compose up -d --scale worker=3
```

El outbox usa `FOR UPDATE SKIP LOCKED` y los consumidores compiten por la cola,
por lo que es seguro ejecutar varias instancias.

## Variables relevantes

```env
RABBITMQ_HOST=rabbitmq
RABBITMQ_PORT=5672
RABBITMQ_USER=guest
RABBITMQ_PASS=guest
RABBITMQ_VHOST=/
RABBITMQ_QUEUE_TYPE=quorum
RABBITMQ_PREFETCH=10
RABBITMQ_MAX_RETRIES=5
OUTBOX_MAX_ATTEMPTS=10
OUTBOX_BASE_DELAY_MS=5000

SMTP_HOST=
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=
SMTP_PASS=
SMTP_FROM="Pastelería Mil Sabores <contacto@milsabores.cl>"
ADMIN_EMAILS=contacto@milsabores.cl
CONTACT_EMAIL_TO=contacto@milsabores.cl
CONTACT_AUTO_REPLY=true
```

En producción usar `amqps://`, un usuario distinto de `guest`, vhost separado y
credenciales en un gestor de secretos.

## Rollback

1. Detener los consumidores o desactivar el envío de correos.
2. Los eventos quedan en el outbox y las colas permanecen durables.
3. Corregir la causa y volver a arrancar el worker.
4. La migración es aditiva; no elimina tablas ni columnas existentes.
