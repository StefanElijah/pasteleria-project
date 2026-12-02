import { Module } from '@nestjs/common';
import { NotificacionesModule } from '../notificaciones/notificaciones.module';
import { OutboxModule } from '../messaging/outbox/outbox.module';
import { HealthController } from './health.controller';

@Module({
  imports: [NotificacionesModule, OutboxModule],
  controllers: [HealthController],
})
export class HealthModule {}
