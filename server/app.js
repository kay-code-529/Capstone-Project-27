import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { createSessionMiddleware } from './config/session.js';
import { env } from './config/env.js';
import healthRoutes from './routes/health.js';
import { createAuthRoutes } from './routes/auth.js';
import { createPropertyRoutes } from './routes/properties.js';
import { createViewingRequestRoutes } from './routes/viewingRequests.js';
import { createInspectionRoutes } from './routes/inspections.js';
import { createAdminRoutes } from './routes/admin.js';
import { createReportRoutes } from './routes/reports.js';
import { createDefaultAuthService } from './services/authService.js';
import { createDefaultPropertyService } from './services/propertyService.js';
import { createDefaultWorkflowService } from './services/workflowService.js';
import { csrfProtect } from './middleware/csrf.js';
import { ApiError, errorHandler } from './middleware/errors.js';

const distDirectory = resolve(process.cwd(), 'dist');
const distIndex = resolve(distDirectory, 'index.html');

export function createApp(options = {}) {
  const app = express();

  app.disable('x-powered-by');
  app.use(helmet());
  app.use(cors({ origin: env.clientOrigin, credentials: true }));
  app.use(express.json());
  app.use(
    createSessionMiddleware({
      store: options.sessionStore,
      secret: options.sessionSecret,
      useMemoryStore: env.nodeEnv === 'test',
    }),
  );

  const workflowService = options.workflowService ?? createDefaultWorkflowService();

  const api = express.Router();
  api.use(csrfProtect);
  api.use(healthRoutes);
  api.use(
    '/auth',
    createAuthRoutes({ authService: options.authService ?? createDefaultAuthService() }),
  );
  api.use(
    '/properties',
    createPropertyRoutes({
      propertyService: options.propertyService ?? createDefaultPropertyService(),
    }),
  );
  api.use('/viewing-requests', createViewingRequestRoutes({ workflowService }));
  api.use('/inspections', createInspectionRoutes({ workflowService }));
  api.use('/admin', createAdminRoutes({ workflowService }));
  api.use('/reports', createReportRoutes({ workflowService }));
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
    next(new ApiError(404, 'NOT_FOUND', `No route for ${req.method} ${req.path}`));
  });

  app.use(errorHandler);

  return app;
}
