import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env.js';
import healthRoutes from './routes/health.js';

const distDirectory = resolve(process.cwd(), 'dist');
const distIndex = resolve(distDirectory, 'index.html');

export function createApp() {
  const app = express();

  app.disable('x-powered-by');
  app.use(helmet());
  app.use(cors({ origin: env.clientOrigin, credentials: true }));
  app.use(express.json());

  const api = express.Router();
  api.use(healthRoutes);
  app.use('/api', api);

  if (existsSync(distIndex)) {
    app.use(express.static(distDirectory));
    app.use((req, res, next) => {
      if (
        req.method === 'GET' &&
        req.path !== '/api' &&
        !req.path.startsWith('/api/')
      ) {
        return res.sendFile(distIndex);
      }
      next();
    });
  }

  app.use((req, res, next) => {
    const error = new Error(`No route for ${req.method} ${req.path}`);
    error.status = 404;
    error.code = 'NOT_FOUND';
    error.expose = true;
    next(error);
  });

  app.use((error, req, res, next) => {
    let status =
      Number.isInteger(error.status) && error.status >= 400 && error.status < 600
        ? error.status
        : 500;
    let code = error.code || (status === 500 ? 'INTERNAL_ERROR' : 'REQUEST_FAILED');
    let message =
      status === 500 && !error.expose ? 'Unexpected server error' : error.message;

    if (error.type === 'entity.parse.failed') {
      status = 400;
      code = 'REQUEST_FAILED';
      message = 'Malformed JSON request';
    }

    res.status(status).json({
      error: { code, message, details: error.details ?? null },
    });
  });

  return app;
}
