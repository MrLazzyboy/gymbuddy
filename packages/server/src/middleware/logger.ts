import type { Request, Response, NextFunction } from 'express';

export interface LoggedRequest extends Request {
  startTime?: number;
}

export const requestLogger = (req: LoggedRequest, res: Response, next: NextFunction) => {
  req.startTime = Date.now();
  
  const timestamp = new Date().toISOString();
  const method = req.method;
  const url = req.url;
  const userAgent = req.get('User-Agent') || 'Unknown';
  const ip = req.ip || req.connection.remoteAddress || 'Unknown';
  
  console.log(`[${timestamp}] ${method} ${url} - ${ip} - ${userAgent}`);
  
  res.on('finish', () => {
    const duration = Date.now() - (req.startTime || 0);
    const status = res.statusCode;
    console.log(`[${timestamp}] ${method} ${url} - ${status} - ${duration}ms`);
  });
  
  next();
};

export const errorLogger = (error: Error, req: Request, res: Response, next: NextFunction) => {
  const timestamp = new Date().toISOString();
  const method = req.method;
  const url = req.url;
  const ip = req.ip || req.connection.remoteAddress || 'Unknown';
  
  console.error(`[${timestamp}] ERROR ${method} ${url} - ${ip}`);
  console.error(`[${timestamp}] ${error.message}`);
  console.error(`[${timestamp}] ${error.stack}`);
  
  next(error);
};
