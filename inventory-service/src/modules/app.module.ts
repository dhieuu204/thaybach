import { Module } from '@nestjs/common';
import { AuthService } from '../auth.service';
import { InventoryConsumer } from '../rabbit.consumer';
import { PrismaService } from '../prisma.service';
import { InventoryController } from './inventory.controller';
import { InventoryService } from './inventory.service';

@Module({
  controllers: [InventoryController],
  providers: [AuthService, PrismaService, InventoryService, InventoryConsumer],
})
export class AppModule {}
