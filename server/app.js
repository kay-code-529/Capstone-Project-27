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
import { createUploadRoutes } from './routes/uploads.js';
import { createNotificationRoutes } from './routes/notifications.js';
import { createRenterRoutes } from './routes/renter.js';
import { createEscrowRoutes } from './routes/escrow.js';
import { createDefaultAuthService } from './services/authService.js';
import { createDefaultPropertyService } from './services/propertyService.js';
import { createDefaultReviewService } from './services/reviewService.js';
import { createDefaultWorkflowService } from './services/workflowService.js';
import { createDefaultMediaService } from './services/mediaService.js';
import {
  createDefaultNotificationService,
  createDefaultSavedPropertyService,
} from './services/notificationService.js';
import { createDefaultEscrowService } from './services/escrowService.js';
import { csrfProtect } from './middleware/csrf.js';
import { ApiError, errorHandler } from './middleware/errors.js';

const distDirectory = resolve(process.cwd(), 'dist');
const distIndex = resolve(distDirectory, 'index.html');

export function createApp(options = {}) {
  const app = express();

  app.disable('x-powered-by');
  // One proxy (the host's TLS terminator), so secure cookies and rate limits see the real client.
  app.set('trust proxy', env.isProduction ? 1 : false);
  app.use(
    helmet({
      // blob: is for previews of photos chosen in the listing form; the tiles are the area map.
      contentSecurityPolicy: {
        directives: { 'img-src': ["'self'", 'data:', 'blob:', 'https://tile.openstreetmap.org'] },
      },
    }),
  );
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
  const mediaService = options.mediaService ?? createDefaultMediaService();
  const notificationService = options.notificationService ?? createDefaultNotificationService();
  const savedPropertyService = options.savedPropertyService ?? createDefaultSavedPropertyService();
  const escrowService = options.escrowService ?? createDefaultEscrowService();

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
      reviewService: options.reviewService ?? createDefaultReviewService(),
    }),
  );
  api.use('/viewing-requests', createViewingRequestRoutes({ workflowService }));
  api.use('/inspections', createInspectionRoutes({ workflowService }));
  api.use('/admin', createAdminRoutes({ workflowService }));
  api.use('/reports', createReportRoutes({ workflowService }));
  api.use('/uploads', createUploadRoutes({ mediaService }));
  api.use('/notifications', createNotificationRoutes({ notificationService }));
  api.use('/renter', createRenterRoutes({ savedPropertyService }));
  api.use('/escrow-simulations', createEscrowRoutes({ escrowService }));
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
