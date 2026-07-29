import { prisma } from '../config/db';
export async function probe() {
  const u = await prisma.user.findMany({ include: { refreshTokens: true } });
  const rt = await prisma.refreshToken.create({
    data: { userId: 'x', tokenHash: 'y', expiresAt: new Date() },
  });
  return { u, rt };
}
