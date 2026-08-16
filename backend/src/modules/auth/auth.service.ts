import { PrismaClient } from '@prisma/client';
import { env } from '../../config/env';
import { ApiError } from '../../middleware/errorHandler';
import { parseDurationToMs } from '../../utils/duration';
import { comparePassword, hashPassword } from './password.utils';
import { generateRefreshToken, hashRefreshToken, signAccessToken } from './token.utils';

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface PublicUser {
  id: string;
  email: string;
}

function toPublicUser(user: { id: string; email: string }): PublicUser {
  return { id: user.id, email: user.email };
}

export class AuthService {
  constructor(private readonly prisma: PrismaClient) {}

  async register(email: string, password: string): Promise<{ user: PublicUser } & AuthTokens> {
    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw new ApiError(409, 'EMAIL_ALREADY_EXISTS', 'An account with this email already exists.');
    }

    const passwordHash = await hashPassword(password);
    const user = await this.prisma.user.create({
      data: { email, passwordHash },
    });

    const tokens = await this.issueTokens(user.id);
    return { user: toPublicUser(user), ...tokens };
  }

  async login(email: string, password: string): Promise<{ user: PublicUser } & AuthTokens> {
    const user = await this.prisma.user.findUnique({ where: { email } });

    const invalidCredentials = () =>
          new ApiError(401, 'INVALID_CREDENTIALS', 'Invalid email or password.');

        if (!user || !user.passwordHash) {
          throw invalidCredentials();
        }

        const passwordMatches = await comparePassword(password, user.passwordHash);
        if (!passwordMatches) {
          throw invalidCredentials();
        }

        if (!user.isActive) {
          throw new ApiError(403, 'ACCOUNT_DISABLED', 'This account has been disabled.');
        }

        const tokens = await this.issueTokens(user.id);
        return { user: toPublicUser(user), ...tokens };
      }
   async refresh(rawRefreshToken: string): Promise<AuthTokens> {
      const tokenHash = hashRefreshToken(rawRefreshToken);
      const stored = await this.prisma.refreshToken.findFirst({ where: { tokenHash } });

      const invalidToken = () =>
        new ApiError(401, 'INVALID_REFRESH_TOKEN', 'Refresh token is invalid or expired.');

      if (!stored || stored.revokedAt || stored.expiresAt < new Date()) {
        throw invalidToken();
      }

      await this.prisma.refreshToken.update({
        where: { id: stored.id },
        data: { revokedAt: new Date() },
      });

      return this.issueTokens(stored.userId);
    }

   //async logout
   async logout(rawRefreshToken: string): Promise<void> {
      const tokenHash = hashRefreshToken(rawRefreshToken);
      await this.prisma.refreshToken.updateMany({
            where: { tokenHash, revokedAt: null },
            data: { revokedAt: new Date() },
          });
        }

   private async issueTokens(userId: string): Promise<AuthTokens> {
       const accessToken = signAccessToken(userId);
       const rawRefreshToken = generateRefreshToken();

       await this.prisma.refreshToken.create({
           data: {
               userId,
               tokenHash: hashRefreshToken(rawRefreshToken),
               expiresAt: new Date(Date.now() + parseDurationToMs(env.JWT_REFRESH_EXPIRES_IN)),
               },
           });
       return { accessToken, refreshToken: rawRefreshToken };
       }
   }
