import { Module } from '@nestjs/common';
import { OutboxModule } from '../../../messaging/outbox/outbox.module';
import { EnviosService } from './envios.service';
import { EnviosController } from './envios.controller';

@Module({
  imports: [OutboxModule],
  controllers: [EnviosController],
  providers: [EnviosService],
  exports: [EnviosService],
})
export class EnviosModule {}
