import { Module } from '@nestjs/common';
import { AuthService } from '../auth.service';
import { PrismaService } from '../prisma.service';
import { ProductsController } from './products.controller';
import { ProductsService } from './products.service';

@Module({
  controllers: [ProductsController],
  providers: [AuthService, PrismaService, ProductsService],
})
export class AppModule {}
