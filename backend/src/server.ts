import { createApp } from './app';
import { env } from './config/env';
import { checkDbConnection } from './config/db';
import { prisma } from './config/db';

async function main() {
    try{
        await checkDbConnection();
        console.log('Database connection OK');
        } catch (err) {
            console.error('Could not connect to database. Is docker-compose up?');
            console.error(err);
            process.exit(1);
        }

        const app = createApp();
        const server = app.listen(env.PORT, () => {
            console.log(`Kinetiq backend listening on http://localhost:${env.PORT}`);
            console.log(`Health check: http://localhost:${env.PORT}/health`);
            });

        const shutdown = async () => {
            console.log('\nShutting down gracefully...');
            server.close();
            await prisma.$disconnect();
            process.exit(0);
            };

        process.on('SIGINT', shutdown);
        process.on('SIGTERM', shutdown);
        }
main();

