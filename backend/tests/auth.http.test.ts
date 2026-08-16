import { describe, expect, it, vi, beforeEach } from 'vitest';
import request from 'supertest';

vi.mock('../src/config/db', () => {
  const users = new Map<string, any>();
  const refreshTokens = new Map<string, any>();
  let idCounter = 0;

  const prisma = {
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
  };

  return { prisma, checkDbConnection: vi.fn(async () => undefined) };
});

const { createApp } = await import('../src/app');

describe('Auth HTTP endpoints (integration)', () => {
  const app = createApp();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('full flow: register -> login -> refresh -> logout', async () => {
    const email = `flow-${Date.now()}@example.com`;

    const registerRes = await request(app)
      .post('/api/v1/auth/register')
      .send({ email, password: 'password123' });
    expect(registerRes.status).toBe(201);
    expect(registerRes.body.user.email).toBe(email);
    expect(registerRes.body.accessToken).toBeTruthy();

    const loginRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ email, password: 'password123' });
    expect(loginRes.status).toBe(200);

    const refreshRes = await request(app)
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: loginRes.body.refreshToken });
    expect(refreshRes.status).toBe(200);
    expect(refreshRes.body.refreshToken).not.toBe(loginRes.body.refreshToken);

    const logoutRes = await request(app)
      .post('/api/v1/auth/logout')
      .send({ refreshToken: refreshRes.body.refreshToken });
    expect(logoutRes.status).toBe(204);
  });

  it('rejects register with a body that fails validation', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({ email: 'not-an-email', password: 'short' });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('rejects register with unexpected extra fields (.strict())', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      email: 'strict@example.com',
      password: 'password123',
      role: 'admin', // attempting privilege escalation via extra field
    });

    expect(res.status).toBe(400);
  });

  it('returns 401 for login with wrong password', async () => {
    const email = `wrongpass-${Date.now()}@example.com`;
    await request(app).post('/api/v1/auth/register').send({ email, password: 'password123' });

    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email, password: 'wrong-password' });

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
  });
});
