import { Module } from '@nestjs/common';
import { AuthService } from '../auth.service';
import { PrismaService } from '../prisma.service';
import { RabbitPublisher } from '../rabbit.publisher';
import { OrdersController } from './orders.controller';
import { OrdersService } from './orders.service';

@Module({
  controllers: [OrdersController],
  providers: [AuthService, PrismaService, RabbitPublisher, OrdersService],
})
export class AppModule {}
