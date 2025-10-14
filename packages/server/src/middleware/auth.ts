import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { ENV } from '../env.js';

export interface AuthPayload {
  userId: string;
  telegramId: number;
}

export interface AuthenticatedRequest extends Request {
  auth?: AuthPayload;
}

export const authenticate = (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) => {
  const header = req.headers.authorization;
  if (!header) {
    return res.status(401).json({ message: 'Unauthorized' });
  }
  const [, token] = header.split(' ');
  if (!token) {
    return res.status(401).json({ message: 'Unauthorized' });
  }

  try {
    const payload = jwt.verify(token, ENV.jwtSecret) as AuthPayload;
    req.auth = payload;
    return next();
  } catch (error) {
    return res.status(401).json({ message: 'Unauthorized' });
  }
};

export const createAuthToken = (payload: AuthPayload) =>
  jwt.sign(payload, ENV.jwtSecret, { expiresIn: '30d' });
