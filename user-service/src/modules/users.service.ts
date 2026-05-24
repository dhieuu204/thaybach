import { Injectable, OnModuleInit, UnauthorizedException, BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import * as bcrypt from 'bcryptjs';
import * as jwt from 'jsonwebtoken';

type TokenPayload = {
  sub: string;
  email: string;
  role: string;
};

@Injectable()
export class UsersService implements OnModuleInit {
  private readonly jwtSecret = process.env.JWT_SECRET || 'change-me-in-production';
  private readonly jwtExpireHours = Number(process.env.JWT_EXPIRE_HOURS || 24);

  constructor(private readonly prisma: PrismaService) {}

  async onModuleInit() {
    await this.seedAdmin();
  }

  async seedAdmin() {
    const email = process.env.ADMIN_EMAIL || 'admin@test.com';
    const password = process.env.ADMIN_PASSWORD || 'admin123456';
    const name = process.env.ADMIN_NAME || 'System Admin';
    const hashedPassword = await bcrypt.hash(password, 10);

    await this.prisma.user.upsert({
      where: { email },
      update: { name, role: 'admin', isActive: true, hashedPassword },
      create: { name, email, role: 'admin', hashedPassword, isActive: true },
    });
  }

  signToken(user: { id: number; email: string; role: string }) {
    return jwt.sign(
      { sub: String(user.id), email: user.email, role: user.role },
      this.jwtSecret,
      { expiresIn: `${this.jwtExpireHours}h` },
    );
  }

  verifyToken(authHeader?: string): TokenPayload {
    const token = this.extractBearer(authHeader);
    try {
      return jwt.verify(token, this.jwtSecret) as TokenPayload;
    } catch {
      throw new UnauthorizedException('Invalid or expired token');
    }
  }

  requireAdmin(authHeader?: string) {
    const payload = this.verifyToken(authHeader);
    if (payload.role !== 'admin') {
      throw new ForbiddenException('Admin access required');
    }
    return payload;
  }

  async register(body: { name?: string; email?: string; password?: string }) {
    if (!body.name || body.name.length < 2) throw new BadRequestException('Name is required');
    if (!body.email) throw new BadRequestException('Email is required');
    if (!body.password || body.password.length < 6) throw new BadRequestException('Password must be at least 6 characters');

    const existing = await this.prisma.user.findUnique({ where: { email: body.email } });
    if (existing) throw new BadRequestException('Email already registered');

    const user = await this.prisma.user.create({
      data: {
        name: body.name,
        email: body.email,
        hashedPassword: await bcrypt.hash(body.password, 10),
      },
    });
    return this.toUserOut(user);
  }

  async login(body: { email?: string; password?: string }) {
    if (!body.email || !body.password) throw new BadRequestException('Email and password are required');

    const user = await this.prisma.user.findUnique({ where: { email: body.email } });
    if (!user || !(await bcrypt.compare(body.password, user.hashedPassword))) {
      throw new UnauthorizedException('Incorrect email or password');
    }
    if (!user.isActive) throw new ForbiddenException('Account has been deactivated');

    return {
      access_token: this.signToken(user),
      token_type: 'bearer',
      expires_in: this.jwtExpireHours * 3600,
    };
  }

  async me(authHeader?: string) {
    const payload = this.verifyToken(authHeader);
    const user = await this.prisma.user.findUnique({ where: { id: Number(payload.sub) } });
    if (!user) throw new NotFoundException('User not found');
    return this.toUserOut(user);
  }

  async getUser(id: number) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException('User not found');
    return this.toUserOut(user);
  }

  async updateUser(id: number, body: { name?: string; email?: string }, authHeader?: string) {
    const payload = this.verifyToken(authHeader);
    if (payload.role !== 'admin' && Number(payload.sub) !== id) {
      throw new ForbiddenException('Not authorized to update this user');
    }

    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException('User not found');

    if (body.email) {
      const existing = await this.prisma.user.findUnique({ where: { email: body.email } });
      if (existing && existing.id !== id) throw new BadRequestException('Email already in use');
    }

    const updated = await this.prisma.user.update({
      where: { id },
      data: { name: body.name, email: body.email },
    });
    return this.toUserOut(updated);
  }

  async deactivateUser(id: number, authHeader?: string) {
    this.requireAdmin(authHeader);
    await this.prisma.user.update({ where: { id }, data: { isActive: false } });
    return { message: `User ${id} has been deactivated` };
  }

  async listUsers(authHeader?: string) {
    this.requireAdmin(authHeader);
    const users = await this.prisma.user.findMany({ orderBy: { id: 'asc' } });
    return users.map((user) => this.toUserOut(user));
  }

  private extractBearer(authHeader?: string) {
    if (!authHeader?.startsWith('Bearer ')) {
      throw new UnauthorizedException('Missing bearer token');
    }
    return authHeader.slice('Bearer '.length);
  }

  private toUserOut(user: any) {
    const { hashedPassword, ...safeUser } = user;
    return {
      id: safeUser.id,
      name: safeUser.name,
      email: safeUser.email,
      role: safeUser.role,
      is_active: safeUser.isActive,
      created_at: safeUser.createdAt,
    };
  }
}
