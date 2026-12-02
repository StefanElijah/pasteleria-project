import { Module } from '@nestjs/common';
import { ThrottlerModule } from '@nestjs/throttler';
import { OutboxModule } from '../../messaging/outbox/outbox.module';
import { ContactoController } from './contacto.controller';
import { ContactoService } from './contacto.service';

@Module({
  imports: [OutboxModule, ThrottlerModule.forRoot([{ ttl: 60000, limit: 5 }])],
  controllers: [ContactoController],
  providers: [ContactoService],
})
export class ContactoModule {}
