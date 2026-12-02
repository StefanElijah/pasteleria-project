import { Module } from '@nestjs/common';
import { OutboxModule } from '../messaging/outbox/outbox.module';
import { EmailService } from './email.service';
import { EmailRenderer } from './email-renderer';
import { NotificacionLogService } from './notificacion-log.service';
import { NotificacionesController } from './notificaciones.controller';
import { NotificacionesService } from './notificaciones.service';

@Module({
  imports: [OutboxModule],
  controllers: [NotificacionesController],
  providers: [
    EmailService,
    EmailRenderer,
    NotificacionLogService,
    NotificacionesService,
  ],
  exports: [EmailService, NotificacionLogService, NotificacionesService],
})
export class NotificacionesModule {}
