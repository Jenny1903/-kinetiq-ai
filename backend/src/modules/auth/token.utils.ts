import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { env } from '../../config/env';

export interface AccessTokenPayload {
    sub: string; //user id
    }

export function signAccessToken(userId: string): string{
    const payload: AccessTokenPayload = { sub: userId };
    return jwt.sign(payload, env.JWT_ACCESS_SECRET, {
        expiresIn: env.JWT_ACCESS_EXPIRES_IN as jwt.SignOptions['expiresIn'],
        });
    }

export function verifyAccessToken(token: string): AccessTokenPayload {
    return jwt.verify(token, env.JWT_ACCESS_SECRET) as AccessTokenPayload;
}

export function generateRefreshToken(): string {
    return crypto.randomBytes(40).toString('hex');
    }

export function hashRefreshToken(rawToken: string): string{
    return crypto.createHash('sha256').update(rawToken).digest('hex');
    }