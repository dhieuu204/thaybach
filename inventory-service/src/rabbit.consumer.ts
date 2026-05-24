import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import * as amqp from 'amqplib';
import { PrismaService } from './prisma.service';

type EventEnvelope = {
  event_id?: string;
  event_type?: string;
  data?: any;
};

@Injectable()
export class InventoryConsumer implements OnModuleInit {
  private readonly logger = new Logger(InventoryConsumer.name);
  private readonly url = process.env.RABBITMQ_URL || 'amqp://guest:guest@localhost:5672/';
  private readonly ordersExchange = 'orders';
  private readonly retryExchange = 'inventory.retry';
  private readonly deadExchange = 'inventory.dead';
  private channel?: amqp.Channel;

  constructor(private readonly prisma: PrismaService) {}

  async onModuleInit() {
    this.start().catch((error) => this.logger.error(`Consumer failed: ${error?.message || error}`));
  }

  private async start() {
    for (let attempt = 1; attempt <= 12; attempt += 1) {
      try {
        const connection = await amqp.connect(this.url);
        this.channel = await connection.createChannel();
        await this.setupTopology(this.channel);
        await this.channel.prefetch(1);
        await this.channel.consume('inventory.order.created.node', (msg) => this.handle('order.created', msg), { noAck: false });
        await this.channel.consume('inventory.order.cancelled.node', (msg) => this.handle('order.cancelled', msg), { noAck: false });
        this.logger.log('Inventory consumer started');
        return;
      } catch (error: any) {
        if (attempt === 12) throw error;
        this.logger.warn(`RabbitMQ not ready attempt=${attempt}/12: ${error?.message || error}`);
        await new Promise((resolve) => setTimeout(resolve, 5000));
      }
    }
  }

  private async setupTopology(ch: amqp.Channel) {
    await ch.assertExchange(this.ordersExchange, 'topic', { durable: true });
    await ch.assertExchange(this.retryExchange, 'direct', { durable: true });
    await ch.assertExchange(this.deadExchange, 'direct', { durable: true });

    await this.setupEventQueues(ch, 'order.created');
    await this.setupEventQueues(ch, 'order.cancelled');
  }

  private async setupEventQueues(ch: amqp.Channel, routingKey: string) {
    const suffix = routingKey.split('.')[1];
    const mainQueue = `inventory.order.${suffix}.node`;
    const retryQueue = `${mainQueue}.retry`;
    const deadQueue = `${mainQueue}.dead`;

    await ch.assertQueue(mainQueue, { durable: true });
    await ch.bindQueue(mainQueue, this.ordersExchange, routingKey);

    await ch.assertQueue(retryQueue, {
      durable: true,
      arguments: {
        'x-message-ttl': 10000,
        'x-dead-letter-exchange': this.ordersExchange,
        'x-dead-letter-routing-key': routingKey,
      },
    });
    await ch.bindQueue(retryQueue, this.retryExchange, `${routingKey}.retry`);

    await ch.assertQueue(deadQueue, { durable: true });
    await ch.bindQueue(deadQueue, this.deadExchange, `${routingKey}.dead`);
  }

  private async handle(expectedType: string, msg: amqp.ConsumeMessage | null) {
    if (!msg || !this.channel) return;
    try {
      const envelope = this.parseMessage(msg);
      const eventId = envelope.event_id || msg.properties.messageId;
      const eventType = envelope.event_type || expectedType;
      const data = envelope.data || envelope;

      if (!eventId) throw new Error('Missing event_id');

      await this.prisma.$transaction(async (tx) => {
        const duplicate = await tx.processedMessage.findUnique({ where: { eventId } });
        if (duplicate) {
          this.logger.log(`Duplicate event ignored event_id=${eventId}`);
          return;
        }

        if (eventType === 'order.created') await this.applyOrderCreated(tx, data);
        if (eventType === 'order.cancelled') await this.applyOrderCancelled(tx, data);

        await tx.processedMessage.create({ data: { eventId, eventType } });
      });

      this.channel.ack(msg);
    } catch (error: any) {
      await this.handleFailure(expectedType, msg, error);
    }
  }

  private parseMessage(msg: amqp.ConsumeMessage): EventEnvelope {
    return JSON.parse(msg.content.toString('utf8'));
  }

  private async applyOrderCreated(tx: any, data: any) {
    for (const item of data.items || []) {
      const productId = Number(item.product_id);
      const quantity = Number(item.quantity);
      const inventory = await tx.inventory.findUnique({ where: { productId } });

      if (!inventory) {
        await tx.inventory.create({
          data: {
            productId,
            productName: item.name || '',
            quantity: Math.max(0, 100 - quantity),
          },
        });
        continue;
      }

      if (inventory.quantity < quantity) {
        throw new Error(`Insufficient stock product_id=${productId}`);
      }

      await tx.inventory.update({
        where: { productId },
        data: { quantity: { decrement: quantity } },
      });
    }
  }

  private async applyOrderCancelled(tx: any, data: any) {
    for (const item of data.items || []) {
      const productId = Number(item.product_id);
      const quantity = Number(item.quantity);
      await tx.inventory.updateMany({
        where: { productId },
        data: { quantity: { increment: quantity } },
      });
    }
  }

  private async handleFailure(expectedType: string, msg: amqp.ConsumeMessage, error: any) {
    if (!this.channel) return;
    const retryCount = Number(msg.properties.headers?.['x-retry-count'] || 0);
    const nextRetryCount = retryCount + 1;
    const body = msg.content;

    if (error instanceof SyntaxError || nextRetryCount > 3) {
      this.logger.error(`Message dead-lettered type=${expectedType} retries=${retryCount} error=${error?.message || error}`);
      this.channel.publish(this.deadExchange, `${expectedType}.dead`, body, {
        persistent: true,
        contentType: msg.properties.contentType,
        messageId: msg.properties.messageId,
        correlationId: msg.properties.correlationId,
        headers: { ...(msg.properties.headers || {}), 'x-error': String(error?.message || error) },
      });
      this.channel.ack(msg);
      return;
    }

    this.logger.warn(`Message retry scheduled type=${expectedType} retry=${nextRetryCount} error=${error?.message || error}`);
    this.channel.publish(this.retryExchange, `${expectedType}.retry`, body, {
      persistent: true,
      contentType: msg.properties.contentType,
      messageId: msg.properties.messageId,
      correlationId: msg.properties.correlationId,
      headers: { ...(msg.properties.headers || {}), 'x-retry-count': nextRetryCount },
    });
    this.channel.ack(msg);
  }
}
