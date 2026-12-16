import express, { type Express, type NextFunction, type Request, type Response } from 'express';
import { createApiRouter } from './routes.ts';

export function configureApiApp(app: Express): Express {
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '2mb' }));

  app.use('/api', createApiRouter());
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  app.use((err: unknown, req: Request, res: Response, next: NextFunction) => {
    if (req.path.startsWith('/api')) {
      console.error('API middleware error:', err);
      res.status(400).json({ error: 'Invalid API request payload.' });
      return;
    }
    next(err);
  });

  return app;
}

export function createApiApp(): Express {
  return configureApiApp(express());
}
