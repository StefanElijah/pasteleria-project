import { Module } from '@nestjs/common';
import { OutboxModule } from './outbox.module';
import { OutboxRelayService } from './outbox.relay';

@Module({
  imports: [OutboxModule],
  providers: [OutboxRelayService],
})
export class OutboxRelayModule {}
