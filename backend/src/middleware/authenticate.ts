import { NextFunction, Request, Response } from 'express';
import { ApiError } from './errorHandler';
import { verifyAccessToken } from '../modules/auth/token.utils.ts';

declare global {
    namespace Express {
        interface Request{
            userId?: string;
            }
        }
    }

export function authenticate(req: Request, _res: Response, next: NextFunction): void {
    const header = req.headers.authorization;
    if(!header?.startsWith('Bearer ')) {
        next(new ApiError(401, 'UNAUTHORIZED', 'Missing or malformed Authorization header.'));
        return;
        }

    const token = header.slice('Bearer '.length);
    try{
        const payload = verifyAccessToken(token);
        req.userId =payload.sub;
        next();
        } catch{
            next(new ApiError(401, 'UNAUTHORIZED', 'Access token is invalid or expired.'));
            }
    }
