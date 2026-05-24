import { Injectable, Logger } from '@nestjs/common';
import * as amqp from 'amqplib';
import { randomUUID } from 'crypto';

@Injectable()
export class RabbitPublisher {
  private readonly logger = new Logger(RabbitPublisher.name);
  private readonly url = process.env.RABBITMQ_URL || 'amqp://guest:guest@localhost:5672/';
  private readonly exchange = 'orders';
  private connection?: any;
  private channel?: any;

  async publish(routingKey: string, data: Record<string, any>, correlationId?: string) {
    const eventId = randomUUID();
    const envelope = {
      event_id: eventId,
      event_type: routingKey,
      version: 1,
      occurred_at: new Date().toISOString(),
      source: 'order-service',
      correlation_id: correlationId || null,
      data,
    };

    try {
      const ch = await this.getChannel();
      const ok = ch.publish(this.exchange, routingKey, Buffer.from(JSON.stringify(envelope)), {
        persistent: true,
        contentType: 'application/json',
        messageId: eventId,
        correlationId,
        headers: { event_type: routingKey, event_version: 1 },
      });
      if (!ok) this.logger.warn(`RabbitMQ write buffer is full for event_id=${eventId}`);
      this.logger.log(`Published ${routingKey} event_id=${eventId} order_id=${data.order_id}`);
      return true;
    } catch (error: any) {
      this.logger.error(`Failed to publish ${routingKey}: ${error?.message || error}`);
      return false;
    }
  }

  private async getChannel() {
    if (this.channel) return this.channel;

    for (let attempt = 1; attempt <= 5; attempt += 1) {
      try {
        this.connection = await amqp.connect(this.url);
        this.channel = await this.connection.createChannel();
        await this.channel.assertExchange(this.exchange, 'topic', { durable: true });
        return this.channel;
      } catch (error: any) {
        if (attempt === 5) throw error;
        this.logger.warn(`RabbitMQ not ready attempt=${attempt}/5: ${error?.message || error}`);
        await new Promise((resolve) => setTimeout(resolve, 2000));
      }
    }

    throw new Error('RabbitMQ channel unavailable');
  }
}
