import { Module } from '@nestjs/common';
import { NotificacionesModule } from '../../notificaciones/notificaciones.module';
import { PedidosProcesamientoService } from '../../pedidos-procesamiento/pedidos-procesamiento.service';
import { ConsumerRunner } from './consumer-runner';
import { NotificacionesConsumer } from './notificaciones.consumer';
import { PedidosConsumer } from './pedidos.consumer';

@Module({
  imports: [NotificacionesModule],
  providers: [
    ConsumerRunner,
    PedidosProcesamientoService,
    NotificacionesConsumer,
    PedidosConsumer,
  ],
})
export class ConsumersModule {}
