import { ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import * as jwt from 'jsonwebtoken';

export type AuthPayload = {
  sub: string;
  email: string;
  role: string;
};

@Injectable()
export class AuthService {
  private readonly jwtSecret = process.env.JWT_SECRET || 'change-me-in-production';

  verify(authHeader?: string): AuthPayload {
    if (!authHeader?.startsWith('Bearer ')) {
      throw new UnauthorizedException('Missing bearer token');
    }
    try {
      return jwt.verify(authHeader.slice('Bearer '.length), this.jwtSecret) as AuthPayload;
    } catch {
      throw new UnauthorizedException('Invalid or expired token');
    }
  }

  requireAdmin(authHeader?: string) {
    const payload = this.verify(authHeader);
    if (payload.role !== 'admin') throw new ForbiddenException('Admin access required');
    return payload;
  }

  userId(payload: AuthPayload) {
    const id = Number(payload.sub);
    if (!Number.isInteger(id) || id <= 0) throw new UnauthorizedException('Invalid token subject');
    return id;
  }

  ensureOwnerOrAdmin(orderUserId: number, payload: AuthPayload) {
    if (payload.role !== 'admin' && this.userId(payload) !== orderUserId) {
      throw new ForbiddenException('Not authorized for this order');
    }
  }
}
