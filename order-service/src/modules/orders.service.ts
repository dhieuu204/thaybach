import { BadGatewayException, BadRequestException, Injectable, NotFoundException, ServiceUnavailableException, GatewayTimeoutException } from '@nestjs/common';
import axios from 'axios';
import { AuthPayload, AuthService } from '../auth.service';
import { PrismaService } from '../prisma.service';
import { RabbitPublisher } from '../rabbit.publisher';

const VALID_STATUSES = new Set(['confirmed', 'shipped', 'delivered', 'cancelled']);

@Injectable()
export class OrdersService {
  private readonly productUrl = process.env.PRODUCT_SERVICE_URL || 'http://product-service:8000';
  private readonly inventoryUrl = process.env.INVENTORY_SERVICE_URL || 'http://inventory-service:8000';
  private readonly httpTimeout = Number(process.env.HTTP_TIMEOUT || 5) * 1000;

  constructor(
    private readonly auth: AuthService,
    private readonly prisma: PrismaService,
    private readonly publisher: RabbitPublisher,
  ) {}

  async create(body: any, payload: AuthPayload, requestId?: string) {
    if (!Array.isArray(body.items) || body.items.length === 0) {
      throw new BadRequestException('Order must contain at least one item');
    }

    const userId = this.auth.userId(payload);
    const orderItems: any[] = [];
    let totalAmount = 0;

    for (const item of body.items) {
      const productId = Number(item.product_id);
      const quantity = Number(item.quantity);
      if (!Number.isInteger(productId) || productId <= 0) throw new BadRequestException('Invalid product_id');
      if (!Number.isInteger(quantity) || quantity <= 0) throw new BadRequestException('Invalid quantity');

      const product = await this.fetchProduct(productId);
      if (!product.is_active) throw new BadRequestException(`Product '${product.name}' is inactive`);

      await this.ensureStock(productId, quantity);

      const subtotal = Math.round(product.price * quantity * 100) / 100;
      totalAmount += subtotal;
      orderItems.push({
        product_id: productId,
        name: product.name,
        price: product.price,
        quantity,
        subtotal,
      });
    }

    const order = await this.prisma.order.create({
      data: {
        userId,
        totalAmount: Math.round(totalAmount * 100) / 100,
        shippingAddress: body.shipping_address,
        notes: body.notes,
        items: orderItems,
        status: 'pending',
      },
    });

    await this.publisher.publish('order.created', this.eventPayload(order), requestId);
    return this.toOut(order);
  }

  async get(id: number, payload: AuthPayload) {
    const order = await this.prisma.order.findUnique({ where: { id } });
    if (!order) throw new NotFoundException('Order not found');
    this.auth.ensureOwnerOrAdmin(order.userId, payload);
    return this.toOut(order);
  }

  async byUser(userId: number, payload: AuthPayload) {
    if (payload.role !== 'admin' && this.auth.userId(payload) !== userId) {
      throw new BadRequestException('Not authorized for this user orders');
    }
    const orders = await this.prisma.order.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
    return orders.map((order) => this.toOut(order));
  }

  async updateStatus(id: number, status: string, requestId?: string) {
    if (!VALID_STATUSES.has(status)) throw new BadRequestException('Invalid order status');

    const order = await this.prisma.order.findUnique({ where: { id } });
    if (!order) throw new NotFoundException('Order not found');
    if (order.status === 'cancelled') throw new BadRequestException('Cannot update a cancelled order');
    if (order.status === 'delivered' && status !== 'cancelled') throw new BadRequestException('Order already delivered');

    const oldStatus = order.status;
    const updated = await this.prisma.order.update({ where: { id }, data: { status } });
    await this.publisher.publish(`order.${status}`, {
      ...this.eventPayload(updated),
      old_status: oldStatus,
      new_status: status,
    }, requestId);
    return this.toOut(updated);
  }

  async cancel(id: number, payload: AuthPayload, requestId?: string) {
    const order = await this.prisma.order.findUnique({ where: { id } });
    if (!order) throw new NotFoundException('Order not found');
    this.auth.ensureOwnerOrAdmin(order.userId, payload);
    if (['shipped', 'delivered'].includes(order.status)) {
      throw new BadRequestException(`Cannot cancel order in status '${order.status}'`);
    }

    const updated = await this.prisma.order.update({ where: { id }, data: { status: 'cancelled' } });
    await this.publisher.publish('order.cancelled', this.eventPayload(updated), requestId);
    return { message: `Order ${id} has been cancelled` };
  }

  async listAll(status?: string) {
    const orders = await this.prisma.order.findMany({
      where: status ? { status } : undefined,
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    return orders.map((order) => this.toOut(order));
  }

  private async fetchProduct(productId: number) {
    try {
      const response = await axios.get(`${this.productUrl}/api/products/${productId}`, { timeout: this.httpTimeout });
      return response.data;
    } catch (error: any) {
      if (error.response?.status === 404) throw new BadRequestException(`Product id=${productId} does not exist`);
      if (error.code === 'ECONNABORTED') throw new GatewayTimeoutException(`Product Service timeout for product_id=${productId}`);
      if (error.response) throw new BadGatewayException('Product Service returned an unexpected error');
      throw new ServiceUnavailableException(`Cannot connect to Product Service: ${error?.message || error}`);
    }
  }

  private async ensureStock(productId: number, quantity: number) {
    try {
      const response = await axios.get(`${this.inventoryUrl}/api/inventory/${productId}`, { timeout: this.httpTimeout });
      if (Number(response.data.available ?? response.data.quantity ?? 0) < quantity) {
        throw new BadRequestException(`Insufficient stock for product_id=${productId}`);
      }
    } catch (error: any) {
      if (error instanceof BadRequestException) throw error;
      if (error.response?.status === 404) throw new BadRequestException(`Inventory not found for product_id=${productId}`);
      if (error.code === 'ECONNABORTED') throw new GatewayTimeoutException(`Inventory Service timeout for product_id=${productId}`);
      if (error.response) throw new BadGatewayException('Inventory Service returned an unexpected error');
      throw new ServiceUnavailableException(`Cannot connect to Inventory Service: ${error?.message || error}`);
    }
  }

  private eventPayload(order: any) {
    return {
      order_id: order.id,
      user_id: order.userId,
      status: order.status,
      total_amount: order.totalAmount,
      shipping_address: order.shippingAddress,
      items: order.items,
    };
  }

  private toOut(order: any) {
    return {
      id: order.id,
      user_id: order.userId,
      status: order.status,
      total_amount: order.totalAmount,
      shipping_address: order.shippingAddress,
      notes: order.notes,
      items: order.items,
      created_at: order.createdAt,
      updated_at: order.updatedAt,
    };
  }
}
