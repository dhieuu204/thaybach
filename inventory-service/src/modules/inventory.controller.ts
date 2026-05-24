import { Body, Controller, Get, Headers, Param, Put } from '@nestjs/common';
import { AuthService } from '../auth.service';
import { InventoryService } from './inventory.service';

@Controller()
export class InventoryController {
  constructor(
    private readonly auth: AuthService,
    private readonly inventory: InventoryService,
  ) {}

  @Get('/health')
  health() {
    return { status: 'ok', service: 'inventory-service', stack: 'nodejs-nestjs' };
  }

  @Get('/api/inventory')
  list() {
    return this.inventory.list();
  }

  @Get('/api/inventory/:productId')
  get(@Param('productId') productId: string) {
    return this.inventory.get(Number(productId));
  }

  @Put('/api/inventory/:productId')
  update(@Param('productId') productId: string, @Body() body: any, @Headers('authorization') authHeader?: string) {
    this.auth.requireAdmin(authHeader);
    return this.inventory.upsert(Number(productId), body);
  }
}
