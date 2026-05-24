import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma.service';

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(body: any) {
    this.validateCreate(body);
    if (body.sku) {
      const existing = await this.prisma.product.findUnique({ where: { sku: body.sku } });
      if (existing) throw new BadRequestException(`SKU '${body.sku}' already exists`);
    }

    const product = await this.prisma.product.create({
      data: {
        name: body.name,
        description: body.description,
        price: Number(body.price),
        category: body.category,
        sku: body.sku,
        imageUrl: body.image_url,
      },
    });
    return this.toOut(product);
  }

  async list(query: any) {
    const page = Math.max(Number(query.page || 1), 1);
    const pageSize = Math.min(Math.max(Number(query.page_size || 10), 1), 100);
    const where: any = { isActive: true };

    if (query.category) where.category = query.category;
    if (query.search) where.name = { contains: String(query.search), mode: 'insensitive' };
    if (query.min_price || query.max_price) {
      where.price = {};
      if (query.min_price) where.price.gte = Number(query.min_price);
      if (query.max_price) where.price.lte = Number(query.max_price);
    }

    const [total, items] = await Promise.all([
      this.prisma.product.count({ where }),
      this.prisma.product.findMany({
        where,
        orderBy: { id: 'asc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);

    return {
      items: items.map((item) => this.toOut(item)),
      total,
      page,
      page_size: pageSize,
      pages: total ? Math.ceil(total / pageSize) : 0,
    };
  }

  async get(id: number) {
    const product = await this.prisma.product.findUnique({ where: { id } });
    if (!product) throw new NotFoundException('Product not found');
    return this.toOut(product);
  }

  async update(id: number, body: any) {
    const existing = await this.prisma.product.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Product not found');

    const product = await this.prisma.product.update({
      where: { id },
      data: {
        name: body.name,
        description: body.description,
        price: body.price === undefined ? undefined : Number(body.price),
        category: body.category,
        imageUrl: body.image_url,
        isActive: body.is_active,
      },
    });
    return this.toOut(product);
  }

  async remove(id: number) {
    const existing = await this.prisma.product.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Product not found');
    await this.prisma.product.update({ where: { id }, data: { isActive: false } });
  }

  async categories() {
    const rows = await this.prisma.product.findMany({
      where: { isActive: true, category: { not: null } },
      distinct: ['category'],
      select: { category: true },
      orderBy: { category: 'asc' },
    });
    return { categories: rows.map((row) => row.category).filter(Boolean) };
  }

  private validateCreate(body: any) {
    if (!body.name || String(body.name).length < 2) throw new BadRequestException('Name is required');
    if (body.price === undefined || Number(body.price) <= 0) throw new BadRequestException('Price must be positive');
  }

  private toOut(product: any) {
    return {
      id: product.id,
      name: product.name,
      description: product.description,
      price: product.price,
      category: product.category,
      sku: product.sku,
      image_url: product.imageUrl,
      is_active: product.isActive,
      created_at: product.createdAt,
    };
  }
}
