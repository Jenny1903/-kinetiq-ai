import cors from 'cors';
import express, { Express, Request, Response } from 'express';
import helmet from 'helmet';
import { errorHandler , notFoundHandler } from './middleware/errorHandler';

export function createApp(): Express {
    const app = express();

    app.use(helmet());
    app.use(cors());
    app.use(express.json({ limit: '2mb'}));

    //healthcheck
    app.get('/health', (_req: Request, res: Response) => {
        res.json({ status: 'ok', timestamp: new Date().toISOString() });
        });

    app.use(notFoundHandler);
    app.use(errorHandler);

    return app;
    }