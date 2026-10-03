import { prisma } from '../config/db';

async function main() {
  console.log('No seed data yet');
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
