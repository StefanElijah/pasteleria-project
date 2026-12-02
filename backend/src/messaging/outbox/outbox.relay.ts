import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { Cron, Interval } from '@nestjs/schedule';
import { OutboxService } from './outbox.service';

@Injectable()
export class OutboxRelayService implements OnApplicationBootstrap {
  private readonly logger = new Logger(OutboxRelayService.name);
  private running = false;

  constructor(private readonly outbox: OutboxService) {}

  onApplicationBootstrap(): void {
    void this.runOnce();
  }

  @Interval(2000)
  async runOnce(): Promise<void> {
    if (this.running) return;
    this.running = true;

    try {
      let total = 0;
      let batch = 0;

      do {
        batch = await this.outbox.publishPending(20);
        total += batch;
      } while (batch === 20 && total < 200);

      if (total > 0) {
        this.logger.log(`Publicados ${total} evento(s) del outbox`);
      }
    } catch (error: any) {
      this.logger.error(`Error publicando outbox: ${error?.message || error}`);
    } finally {
      this.running = false;
    }
  }

  @Cron('0 3 * * *')
  async cleanup(): Promise<void> {
    try {
      const deleted = await this.outbox.cleanupPublished(90);
      if (deleted > 0) {
        this.logger.log(`Eliminados ${deleted} eventos publicados antiguos`);
      }
    } catch (error: any) {
      this.logger.warn(
        `No se pudo limpiar el outbox: ${error?.message || error}`,
      );
    }
  }
}
