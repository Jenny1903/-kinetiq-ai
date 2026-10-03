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

//login compares against this when the email doesn't exist, so the response time is the same whether or not the account exists
const dummyHashPromise = hashPassword('kinetiq-timing-equalizer');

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

    //Always run exactly one bcrypt comparison, even for unknown emails.
    const hashToCheck = user?.passwordHash ?? (await dummyHashPromise);
    const passwordMatches = await comparePassword(password, hashToCheck);

    if (!user || !user.passwordHash || !passwordMatches) {
      throw new ApiError(401, 'INVALID_CREDENTIALS', 'Invalid email or password.');
    }

    if (!user.isActive) {
      throw new ApiError(403, 'ACCOUNT_DISABLED', 'This account has been disabled.');
    }

    const tokens = await this.issueTokens(user.id);
    return { user: toPublicUser(user), ...tokens };
  }

  async refresh(rawRefreshToken: string): Promise<AuthTokens> {
    const invalidToken = () =>
      new ApiError(401, 'INVALID_REFRESH_TOKEN', 'Refresh token is invalid or expired.');

    const tokenHash = hashRefreshToken(rawRefreshToken);
    const stored = await this.prisma.refreshToken.findUnique({ where: { tokenHash } });

    if (!stored || stored.revokedAt || stored.expiresAt < new Date()) {
      throw invalidToken();
    }

    //disabled account must not be able to keep refreshing.
    const user = await this.prisma.user.findUnique({
      where: { id: stored.userId },
      select: { isActive: true },
    });
    if (!user?.isActive) {
      throw invalidToken();
    }

    // Atomic rotation: only ONE concurrent request can revoke this token.
    ///(A plain findFirst + update lets two parallel refreshes both succeed.)
    const rotated = await this.prisma.refreshToken.updateMany({
      where: { id: stored.id, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    if (rotated.count !== 1) {
      throw invalidToken();
    }

    return this.issueTokens(stored.userId);
  }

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