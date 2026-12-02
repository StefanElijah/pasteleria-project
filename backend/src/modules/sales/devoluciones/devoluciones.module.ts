import { Module } from '@nestjs/common';
import { DevolucionesService } from './devoluciones.service';
import { DevolucionesController } from './devoluciones.controller';
import { LoyaltyModule } from '@modules/loyalty/loyalty.module';
import { OutboxModule } from '../../../messaging/outbox/outbox.module';

@Module({
  imports: [LoyaltyModule, OutboxModule],
  controllers: [DevolucionesController],
  providers: [DevolucionesService],
})
export class DevolucionesModule {}
