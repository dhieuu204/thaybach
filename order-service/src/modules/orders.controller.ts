import { Body, Controller, Delete, Get, Headers, Param, Patch, Post, Query } from '@nestjs/common';
import { AuthService } from '../auth.service';
import { OrdersService } from './orders.service';

@Controller()
export class OrdersController {
  constructor(
    private readonly auth: AuthService,
    private readonly orders: OrdersService,
  ) {}

  @Get('/health')
  health() {
    return { status: 'ok', service: 'order-service', stack: 'nodejs-nestjs' };
  }

  @Post('/api/orders')
  create(@Body() body: any, @Headers('authorization') authHeader?: string, @Headers('x-request-id') requestId?: string) {
    const payload = this.auth.verify(authHeader);
    return this.orders.create(body, payload, requestId);
  }

  @Get('/api/orders')
  list(@Query('status') status: string | undefined, @Headers('authorization') authHeader?: string) {
    this.auth.requireAdmin(authHeader);
    return this.orders.listAll(status);
  }

  @Get('/api/orders/by-user/:userId')
  byUser(@Param('userId') userId: string, @Headers('authorization') authHeader?: string) {
    const payload = this.auth.verify(authHeader);
    return this.orders.byUser(Number(userId), payload);
  }

  @Get('/api/orders/:id')
  get(@Param('id') id: string, @Headers('authorization') authHeader?: string) {
    const payload = this.auth.verify(authHeader);
    return this.orders.get(Number(id), payload);
  }

  @Patch('/api/orders/:id/status')
  updateStatus(@Param('id') id: string, @Body() body: any, @Headers('authorization') authHeader?: string, @Headers('x-request-id') requestId?: string) {
    this.auth.requireAdmin(authHeader);
    return this.orders.updateStatus(Number(id), body.status, requestId);
  }

  @Delete('/api/orders/:id')
  cancel(@Param('id') id: string, @Headers('authorization') authHeader?: string, @Headers('x-request-id') requestId?: string) {
    const payload = this.auth.verify(authHeader);
    return this.orders.cancel(Number(id), payload, requestId);
  }
}
