import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma.service';

@Injectable()
export class InventoryService {
  constructor(private readonly prisma: PrismaService) {}

  async list() {
    const items = await this.prisma.inventory.findMany({ orderBy: { productId: 'asc' } });
    return items.map((item) => this.toOut(item));
  }

  async get(productId: number) {
    const item = await this.prisma.inventory.findUnique({ where: { productId } });
    if (!item) throw new NotFoundException('Inventory record not found');
    return this.toOut(item);
  }

  async upsert(productId: number, body: any) {
    const quantity = Math.max(Number(body.quantity ?? 0), 0);
    const item = await this.prisma.inventory.upsert({
      where: { productId },
      update: {
        quantity,
        productName: body.product_name || undefined,
      },
      create: {
        productId,
        quantity,
        productName: body.product_name || '',
      },
    });
    return this.toOut(item);
  }

  toOut(item: any) {
    return {
      product_id: item.productId,
      product_name: item.productName,
      quantity: item.quantity,
      reserved: item.reserved,
      available: Math.max(0, item.quantity - item.reserved),
      updated_at: item.updatedAt,
    };
  }
}
