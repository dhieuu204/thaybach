import { ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import * as jwt from 'jsonwebtoken';

@Injectable()
export class AuthService {
  private readonly jwtSecret = process.env.JWT_SECRET || 'change-me-in-production';

  verify(authHeader?: string) {
    if (!authHeader?.startsWith('Bearer ')) {
      throw new UnauthorizedException('Missing bearer token');
    }
    try {
      return jwt.verify(authHeader.slice('Bearer '.length), this.jwtSecret) as any;
    } catch {
      throw new UnauthorizedException('Invalid or expired token');
    }
  }

  requireAdmin(authHeader?: string) {
    const payload = this.verify(authHeader);
    if (payload.role !== 'admin') {
      throw new ForbiddenException('Admin access required');
    }
    return payload;
  }
}
