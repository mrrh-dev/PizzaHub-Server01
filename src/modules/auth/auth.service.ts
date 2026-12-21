import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import { ObjectId } from 'mongodb';
import { ApiException } from '../../common/exceptions/api.exception.js';
import type { AppConfig } from '../../config/configuration.js';
import type { UserDocument } from '../../database/documents/user.document.js';
import { UsersRepository } from '../../database/repositories/users.repository.js';

/**
 * Verifies Better Auth JWTs (signature, issuer, expiry) and loads the user.
 * The role always comes from the database, never from the token.
 */
@Injectable()
export class AuthService {
  private readonly jwks: ReturnType<typeof createRemoteJWKSet>;
  private readonly issuer: string;

  constructor(
    config: ConfigService<AppConfig, true>,
    private readonly users: UsersRepository,
  ) {
    this.issuer = config.get('betterAuthUrl', { infer: true });
    this.jwks = createRemoteJWKSet(new URL(`${this.issuer}/api/auth/jwks`));
  }

  async verifyAuthorizationHeader(
    authorization: string | undefined,
  ): Promise<UserDocument> {
    if (!authorization?.startsWith('Bearer ')) {
      throw new ApiException(401, 'Authentication required');
    }

    let sub: string | undefined;
    try {
      const { payload } = await jwtVerify(authorization.slice(7), this.jwks, {
        issuer: this.issuer,
        audience: this.issuer,
      });
      sub = payload.sub;
    } catch {
      throw new ApiException(401, 'Invalid or expired token');
    }

    const user =
      typeof sub === 'string' && /^[a-f\d]{24}$/i.test(sub)
        ? await this.users.findById(new ObjectId(sub))
        : null;

    if (!user) {
      throw new ApiException(401, 'Account not found');
    }
    if (user.isBlocked) {
      throw new ApiException(403, 'Your account has been blocked', 'BLOCKED');
    }

    return user;
  }
}
