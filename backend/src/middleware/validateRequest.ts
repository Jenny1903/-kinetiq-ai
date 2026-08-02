import { NextFunction, Request, Response } from 'express';
import { ZodSchema } from 'zod';
import { ApiError } from './errorHandler';

export function validateBody(schema: ZodSchema) {
    return (req: Request, _res: Response, next: NextFunction): void => {
        const result = schema.safeParse(req.body);
        if(!result.success) {
            const message = result.error.errors
            .map((e) => `${e.path.join('.')}: ${e.message}`)
            .join('; ');
            next(new ApiError(400, 'VALIDATION_ERROR', message));
            return;
            }
        req.body = result.data;
        next();
        }
    }
