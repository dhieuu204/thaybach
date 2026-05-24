import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import * as amqp from 'amqplib';

const TEMPLATES: Record<string, [string, string]> = {
  'order.created': ['Dat hang thanh cong', 'Don hang #{order_id} da duoc dat. Tong tien: {total_amount} VND.'],
  'order.confirmed': ['Don hang da xac nhan', 'Don hang #{order_id} da duoc xac nhan.'],
  'order.shipped': ['Dang giao hang', 'Don hang #{order_id} da duoc giao cho don vi van chuyen.'],
  'order.delivered': ['Giao hang thanh cong', 'Don hang #{order_id} da giao thanh cong.'],
  'order.cancelled': ['Don hang da huy', 'Don hang #{order_id} da bi huy.'],
};

@Injectable()
export class NotificationConsumer implements OnModuleInit {
  private readonly logger = new Logger(NotificationConsumer.name);
  private readonly url = process.env.RABBITMQ_URL || 'amqp://guest:guest@localhost:5672/';
  private readonly exchange = 'orders';

  async onModuleInit() {
    this.start().catch((error) => this.logger.error(`Consumer failed: ${error?.message || error}`));
  }

  private async start() {
    for (let attempt = 1; attempt <= 12; attempt += 1) {
      try {
        const connection = await amqp.connect(this.url);
        const channel = await connection.createChannel();
        await channel.assertExchange(this.exchange, 'topic', { durable: true });
        await channel.assertQueue('notifications.all_order_events.node', { durable: true });
        await channel.bindQueue('notifications.all_order_events.node', this.exchange, 'order.*');
        await channel.prefetch(1);
        await channel.consume('notifications.all_order_events.node', (msg) => {
          if (!msg) return;
          try {
            const envelope = JSON.parse(msg.content.toString('utf8'));
            const eventType = envelope.event_type || msg.fields.routingKey;
            const data = envelope.data || envelope;
            this.send(eventType, data);
            channel.ack(msg);
          } catch (error: any) {
            this.logger.error(`Invalid notification message: ${error?.message || error}`);
            channel.nack(msg, false, false);
          }
        });
        this.logger.log("Notification consumer started for routing key 'order.*'");
        return;
      } catch (error: any) {
        if (attempt === 12) throw error;
        this.logger.warn(`RabbitMQ not ready attempt=${attempt}/12: ${error?.message || error}`);
        await new Promise((resolve) => setTimeout(resolve, 5000));
      }
    }
  }

  private send(eventType: string, data: any) {
    const [subject, template] = TEMPLATES[eventType] || ['Order event', 'Order #{order_id} changed.'];
    const body = template
      .replace('{order_id}', String(data.order_id ?? '?'))
      .replace('{total_amount}', String(data.total_amount ?? 0));
    const userId = data.user_id ?? 0;
    this.logger.log(`[EMAIL] user_id=${userId} subject="${subject}" body="${body}"`);
    this.logger.log(`[SMS] user_id=${userId} ${subject}: ${body}`);
    this.logger.log(`[PUSH] user_id=${userId} ${subject}: ${body}`);
  }
}
