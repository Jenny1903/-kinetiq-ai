import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from '../../src/modules/auth/auth.service';
import { hashPassword } from '../../src/modules/auth/password.utils';
import { ApiError } from '../../src/middleware/errorHandler';

/**
 * A minimal fake Prisma client - just enough of the shape AuthService
 * actually calls. This lets us test real business logic (duplicate email,
 * wrong password, token rotation) without a live Postgres connection -
 * which matters here because this sandbox can't reach one anyway, but it's
 * also just good practice: unit tests for business logic shouldn't need a
 * real database at all.
 */
function createMockPrisma() {
  const users = new Map<string, any>();
  const refreshTokens = new Map<string, any>();
  let idCounter = 0;

  return {
    user: {
      findUnique: vi.fn(async ({ where: { email } }: any) => {
        return [...users.values()].find((u) => u.email === email) ?? null;
      }),
      create: vi.fn(async ({ data }: any) => {
        const user = { id: `user-${++idCounter}`, isActive: true, ...data };
        users.set(user.id, user);
        return user;
      }),
    },
    refreshToken: {
      create: vi.fn(async ({ data }: any) => {
        const token = { id: `rt-${++idCounter}`, revokedAt: null, ...data };
        refreshTokens.set(token.id, token);
        return token;
      }),
      findFirst: vi.fn(async ({ where: { tokenHash } }: any) => {
        return [...refreshTokens.values()].find((t) => t.tokenHash === tokenHash) ?? null;
      }),
      update: vi.fn(async ({ where: { id }, data }: any) => {
        const existing = refreshTokens.get(id);
        const updated = { ...existing, ...data };
        refreshTokens.set(id, updated);
        return updated;
      }),
      updateMany: vi.fn(async ({ where: { tokenHash }, data }: any) => {
        const match = [...refreshTokens.values()].find((t) => t.tokenHash === tokenHash);
        if (match) refreshTokens.set(match.id, { ...match, ...data });
        return { count: match ? 1 : 0 };
      }),
    },
    _debug: { users, refreshTokens },
  };
}

describe('AuthService', () => {
  let mockPrisma: ReturnType<typeof createMockPrisma>;
  let authService: AuthService;

  beforeEach(() => {
    mockPrisma = createMockPrisma();
    authService = new AuthService(mockPrisma as any);
  });

  describe('register', () => {
    it('creates a new user and returns tokens', async () => {
      const result = await authService.register('new@example.com', 'password123');

      expect(result.user.email).toBe('new@example.com');
      expect(result.accessToken).toBeTruthy();
      expect(result.refreshToken).toBeTruthy();
      //password hash should never leak onto the returned user object
      expect((result.user as any).passwordHash).toBeUndefined();
    });

    it('rejects a duplicate email with 409', async () => {
      await authService.register('dup@example.com', 'password123');

      await expect(authService.register('dup@example.com', 'password456')).rejects.toMatchObject({
        statusCode: 409,
        code: 'EMAIL_ALREADY_EXISTS',
      });
    });
  });

  describe('login', () => {
    it('logs in with correct credentials', async () => {
      await authService.register('user@example.com', 'correct-password');
      const result = await authService.login('user@example.com', 'correct-password');

      expect(result.user.email).toBe('user@example.com');
      expect(result.accessToken).toBeTruthy();
    });

    it('rejects a wrong password with 401 INVALID_CREDENTIALS', async () => {
      await authService.register('user2@example.com', 'correct-password');

      await expect(
        authService.login('user2@example.com', 'wrong-password'),
      ).rejects.toMatchObject({
        statusCode: 401,
        code: 'INVALID_CREDENTIALS',
      });
    });

    it('rejects a non-existent email with the SAME error as wrong password', async () => {
      // Same error code/message on purpose - see auth.service.ts comment on
      // why leaking "no such user" vs "wrong password" is an enumeration risk.
      await expect(
        authService.login('nobody@example.com', 'whatever'),
      ).rejects.toMatchObject({
        statusCode: 401,
        code: 'INVALID_CREDENTIALS',
      });
    });
  });

  describe('refresh', () => {
    it('issues a new token pair and revokes the old refresh token', async () => {
      const { refreshToken } = await authService.register('rotate@example.com', 'password123');

      const refreshed = await authService.refresh(refreshToken);
      expect(refreshed.accessToken).toBeTruthy();
      expect(refreshed.refreshToken).not.toBe(refreshToken);

      // Reusing the OLD refresh token should now fail - this is the
      // reuse-detection behavior rotation is meant to provide.
      await expect(authService.refresh(refreshToken)).rejects.toMatchObject({
        statusCode: 401,
        code: 'INVALID_REFRESH_TOKEN',
      });
    });

    it('rejects a garbage refresh token', async () => {
      await expect(authService.refresh('not-a-real-token')).rejects.toMatchObject({
        statusCode: 401,
        code: 'INVALID_REFRESH_TOKEN',
      });
    });
  });

  describe('logout', () => {
    it('revokes the refresh token so it can no longer be used', async () => {
      const { refreshToken } = await authService.register('logout@example.com', 'password123');

      await authService.logout(refreshToken);

      await expect(authService.refresh(refreshToken)).rejects.toBeInstanceOf(ApiError);
    });

    it('is idempotent - logging out twice does not throw', async () => {
      const { refreshToken } = await authService.register('logout2@example.com', 'password123');
      await authService.logout(refreshToken);
      await expect(authService.logout(refreshToken)).resolves.not.toThrow();
    });
  });
});

describe('password hashing', () => {
  it('never stores the plaintext password', async () => {
    const hash = await hashPassword('super-secret');
    expect(hash).not.toBe('super-secret');
    expect(hash.length).toBeGreaterThan(20);
  });
});