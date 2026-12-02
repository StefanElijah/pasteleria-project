-- CreateEnum
CREATE TYPE "EstadoMensajeContacto" AS ENUM ('NUEVO', 'LEIDO', 'RESPONDIDO', 'ARCHIVADO');

-- CreateEnum
CREATE TYPE "EstadoOutbox" AS ENUM ('PENDIENTE', 'PROCESANDO', 'PUBLICADO', 'FALLIDO');

-- CreateEnum
CREATE TYPE "EstadoNotificacion" AS ENUM ('PENDIENTE', 'ENVIANDO', 'ENVIADA', 'FALLIDA');

-- CreateTable
CREATE TABLE "mensajes_contacto" (
    "id" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "telefono" TEXT,
    "asunto" TEXT,
    "mensaje" TEXT NOT NULL,
    "estado" "EstadoMensajeContacto" NOT NULL DEFAULT 'NUEVO',
    "notaInterna" TEXT,
    "respondidoEn" TIMESTAMP(3),
    "idempotencyKey" TEXT,
    "ip" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "mensajes_contacto_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "outbox_events" (
    "id" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "eventType" TEXT NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "aggregateType" TEXT NOT NULL,
    "aggregateId" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "headers" JSONB,
    "status" "EstadoOutbox" NOT NULL DEFAULT 'PENDIENTE',
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "availableAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lockedAt" TIMESTAMP(3),
    "publishedAt" TIMESTAMP(3),
    "lastError" TEXT,
    "correlationId" TEXT,
    "causationId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "outbox_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "eventos_procesados" (
    "id" TEXT NOT NULL,
    "consumer" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "processedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "eventos_procesados_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notificaciones" (
    "id" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "eventType" TEXT NOT NULL,
    "tipo" TEXT NOT NULL,
    "aggregateType" TEXT NOT NULL,
    "aggregateId" TEXT NOT NULL,
    "destinatario" TEXT NOT NULL,
    "asunto" TEXT NOT NULL,
    "estado" "EstadoNotificacion" NOT NULL DEFAULT 'PENDIENTE',
    "intentos" INTEGER NOT NULL DEFAULT 0,
    "error" TEXT,
    "providerMessageId" TEXT,
    "payload" JSONB NOT NULL,
    "enviadaEn" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "notificaciones_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "mensajes_contacto_idempotencyKey_key" ON "mensajes_contacto"("idempotencyKey");

-- CreateIndex
CREATE INDEX "mensajes_contacto_estado_idx" ON "mensajes_contacto"("estado");

-- CreateIndex
CREATE INDEX "mensajes_contacto_email_idx" ON "mensajes_contacto"("email");

-- CreateIndex
CREATE INDEX "mensajes_contacto_createdAt_idx" ON "mensajes_contacto"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "outbox_events_eventId_key" ON "outbox_events"("eventId");

-- CreateIndex
CREATE INDEX "outbox_events_status_availableAt_idx" ON "outbox_events"("status", "availableAt");

-- CreateIndex
CREATE INDEX "outbox_events_aggregateType_aggregateId_idx" ON "outbox_events"("aggregateType", "aggregateId");

-- CreateIndex
CREATE INDEX "outbox_events_eventType_idx" ON "outbox_events"("eventType");

-- CreateIndex
CREATE INDEX "eventos_procesados_processedAt_idx" ON "eventos_procesados"("processedAt");

-- CreateIndex
CREATE UNIQUE INDEX "eventos_procesados_consumer_eventId_key" ON "eventos_procesados"("consumer", "eventId");

-- CreateIndex
CREATE INDEX "notificaciones_estado_createdAt_idx" ON "notificaciones"("estado", "createdAt");

-- CreateIndex
CREATE INDEX "notificaciones_aggregateType_aggregateId_idx" ON "notificaciones"("aggregateType", "aggregateId");

-- CreateIndex
CREATE INDEX "notificaciones_eventType_idx" ON "notificaciones"("eventType");

-- CreateIndex
CREATE UNIQUE INDEX "notificaciones_eventId_tipo_destinatario_key" ON "notificaciones"("eventId", "tipo", "destinatario");
