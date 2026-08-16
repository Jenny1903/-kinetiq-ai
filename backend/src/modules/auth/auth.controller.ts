import { Request, Response } from 'express';
import { prisma } from '../../config/db';
import { AuthService } from './auth.service';
import { LoginInput, RefreshInput, RegisterInput } from './auth.schemas';

const authService = new AuthService(prisma);

export async function registerHandler(req: Request, res: Response): Promise<void> {
    const { email, password } = req.body as RegisterInput;
    const result = await authService.register(email, password);
    res.status(201).json(result);
}

export async function loginHandler(req: Request, res: Response): Promise<void> {
    const { email, password } = req.body as LoginInput;
    const result = await authService.login(email, password);
    res.status(200).json(result);
}

export async function refreshHandler(req: Request, res: Response): Promise<void> {
    const { refreshToken } = req.body as RefreshInput;
    const result = await authService.refresh(refreshToken);
    res.status(200).json(result);
}

export async function logoutHandler(req: Request, res: Response): Promise<void> {
    const { refreshToken } = req.body as RefreshInput;
    await authService.logout(refreshToken);
    res.status(204).send();
}

