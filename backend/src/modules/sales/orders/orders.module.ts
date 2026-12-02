import { Module } from '@nestjs/common';
import { OrdersService } from './orders.service';
import { OrdersController } from './orders.controller';
import { CartModule } from '@modules/sales/cart/cart.module';
import { LoyaltyModule } from '@modules/loyalty/loyalty.module';
import { OutboxModule } from '../../../messaging/outbox/outbox.module';

@Module({
  imports: [CartModule, LoyaltyModule, OutboxModule],
  controllers: [OrdersController],
  providers: [OrdersService],
})
export class OrdersModule {}
