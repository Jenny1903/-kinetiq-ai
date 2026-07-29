import { PrismaClient } from '@prisma/client';
import { env } from './env';

export const prisma = new PrismaClient({
  log: env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
});

export async function checkDbConnection(): Promise<void> {
  await prisma.$queryRaw`SELECT 1`;
}
