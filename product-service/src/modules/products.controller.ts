import { Body, Controller, Delete, Get, Headers, HttpCode, Param, Post, Put, Query } from '@nestjs/common';
import { AuthService } from '../auth.service';
import { ProductsService } from './products.service';

@Controller()
export class ProductsController {
  constructor(
    private readonly auth: AuthService,
    private readonly products: ProductsService,
  ) {}

  @Get('/health')
  health() {
    return { status: 'ok', service: 'product-service', stack: 'nodejs-nestjs' };
  }

  @Post('/api/products')
  create(@Body() body: any, @Headers('authorization') authHeader?: string) {
    this.auth.requireAdmin(authHeader);
    return this.products.create(body);
  }

  @Get('/api/products')
  list(@Query() query: any) {
    return this.products.list(query);
  }

  @Get('/api/products/categories/list')
  categories() {
    return this.products.categories();
  }

  @Get('/api/products/:id')
  get(@Param('id') id: string) {
    return this.products.get(Number(id));
  }

  @Put('/api/products/:id')
  update(@Param('id') id: string, @Body() body: any, @Headers('authorization') authHeader?: string) {
    this.auth.requireAdmin(authHeader);
    return this.products.update(Number(id), body);
  }

  @Delete('/api/products/:id')
  @HttpCode(204)
  remove(@Param('id') id: string, @Headers('authorization') authHeader?: string) {
    this.auth.requireAdmin(authHeader);
    return this.products.remove(Number(id));
  }
}
