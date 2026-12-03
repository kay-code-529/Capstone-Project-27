// Browser storage mode: the API runs inside the page. Requests to /api/... go
// through the same validation rules and services as on the server, but every
// table lives in this browser's localStorage. Nothing is shared between devices.
import { body, header, validationResult } from 'express-validator';
import { ApiError } from '../../server/middleware/errors.js';
import { registerRules, validationRules } from '../../server/middleware/validate.js';
import { buildDemoRows, INSERT_ORDER } from '../../server/data/demoRows.js';
import { createAuthServiceFromModels } from '../../server/services/authService.js';
import { createEscrowServiceFromModels } from '../../server/services/escrowService.js';
import {
  createNotificationServiceFromModels,
  createSavedPropertyServiceFromModels,
} from '../../server/services/notificationService.js';
import { createPropertyServiceFromModels } from '../../server/services/propertyService.js';
import { createReviewServiceFromModels } from '../../server/services/reviewService.js';
import { createWorkflowServiceFromModels } from '../../server/services/workflowService.js';
import { createRules as listingCreateRules, listRules, updateRules } from '../../server/validation/propertyRules.js';
import { reviewRules } from '../../server/validation/reviewRules.js';
import {
  createRules as viewingCreateRules,
  questionRules,
  rescheduleRules,
  respondRules,
} from '../../server/validation/viewingRules.js';
import { createLocalDb } from './localDb.js';
import { randomBytes } from './shims/crypto.js';
import { createBrowserMediaService, createFileStore } from './media.js';

export const SESSION_KEY = 'rentsafe.browser-session.v1';
const SESSION_LIFETIME_MS = 2 * 60 * 60 * 1000;
// Sign-up on the server offers renter and landlord only. Browser mode has no
// one to create staff accounts, so it also offers inspector and admin.
const BROWSER_SIGNUP_ROLES = ['renter', 'landlord', 'inspector', 'admin'];

const reasonRule = body('reason').isString().trim().notEmpty().withMessage('reason is required.');

// [method, path, who may call it, validation rules, handler]
function buildRoutes(s) {
  const any = 'signed-in';
  return [
    ['GET', '/api/health', null, [], () => [200, { status: 'ok', storage: 'browser' }]],

    ['POST', '/api/auth/register', null, registerRules(BROWSER_SIGNUP_ROLES), async ({ body: input }) => [201, { user: await s.auth.register(input) }]],
    ['POST', '/api/auth/login', null, validationRules('login'), async ({ body: input }) => {
      const user = await s.auth.login(input.email, input.password);
      s.signIn(user);
      return [200, { user }];
    }],
    ['POST', '/api/auth/logout', any, [], () => {
      s.signOut();
      return [204, null];
    }],
    ['GET', '/api/auth/me', any, [], async ({ user }) => {
      const found = await s.auth.findById(user.id);
      if (!found) throw new ApiError(401, 'UNAUTHENTICATED', 'Authentication required.');
      return [200, { user: found }];
    }],
    ['POST', '/api/auth/password-reset/request', null, validationRules('passwordResetRequest'), async ({ body: input }) => {
      const token = await s.requestReset(input.email);
      // No email can be sent from a browser, so the link is handed back here.
      return [202, {
        message: 'If the account exists, a reset link has been issued.',
        ...(token ? { resetPath: `/reset-password/${encodeURIComponent(token)}` } : {}),
      }];
    }],
    ['POST', '/api/auth/password-reset/:token', null, validationRules('passwordResetConfirm'), async ({ params, body: input }) => {
      const result = await s.auth.resetPassword(params.token, input.password);
      if (s.session()?.userId === String(result?.userId)) s.signOut();
      return [200, { message: 'Password updated. Please sign in again.' }];
    }],

    ['GET', '/api/properties', null, listRules, async ({ query }) => [200, await s.property.listProperties(query, {
      page: query.page,
      pageSize: query.pageSize,
      sort: query.sort,
    })]],
    ['GET', '/api/properties/mine', ['landlord'], [], async ({ user, query }) => [200, await s.property.listOwnProperties(user.id, query)]],
    ['GET', '/api/properties/mine/:id', ['landlord'], [], async ({ user, params }) => [200, await s.property.getOwnProperty(user.id, params.id)]],
    ['GET', '/api/properties/:id/trust-report', null, [], async ({ params }) => [200, await s.property.getTrustReport(params.id)]],
    ['GET', '/api/properties/:id/timeline', null, [], async ({ params }) => [200, await s.property.getTimeline(params.id)]],
    ['GET', '/api/properties/:id/reviews/mine', ['renter'], [], async ({ user, params }) => [200, await s.reviews.getOwnReview(user.id, params.id)]],
    ['POST', '/api/properties/:id/reviews', ['renter'], reviewRules(), async ({ user, params, body: input }) => {
      const { review, created } = await s.reviews.submitReview(user.id, params.id, input);
      return [created ? 201 : 200, { review }];
    }],
    ['GET', '/api/properties/:id', null, [], async ({ params }) => [200, await s.property.getPropertyDetail(params.id)]],
    ['POST', '/api/properties', ['landlord'], listingCreateRules(), async ({ user, body: input }) => [201, await s.property.createProperty(user.id, input)]],
    ['PATCH', '/api/properties/:id', ['landlord', 'admin'], updateRules(), async ({ user, params, body: input }) => [
      200,
      await s.property.updateProperty({ id: user.id, role: user.role }, params.id, input),
    ]],

    ['GET', '/api/viewing-requests', any, [], async ({ user, query }) => [200, await s.workflow.listViewingRequests(user, query)]],
    ['POST', '/api/viewing-requests', ['renter'], viewingCreateRules(), async ({ user, body: input }) => [201, { request: await s.workflow.createViewingRequest(user.id, input) }]],
    ['POST', '/api/viewing-requests/questions', ['renter'], questionRules(), async ({ user, body: input }) => [201, await s.workflow.askLandlord(user.id, input)]],
    ['PATCH', '/api/viewing-requests/:id/respond', ['landlord'], respondRules(), async ({ user, params, body: input }) => [200, { request: await s.workflow.respondToRequest(user.id, params.id, input.action) }]],
    ['PATCH', '/api/viewing-requests/:id/reschedule', ['renter'], rescheduleRules(), async ({ user, params, body: input }) => [200, { request: await s.workflow.rescheduleRequest(user.id, params.id, input) }]],
    ['PATCH', '/api/viewing-requests/:id/cancel', ['renter'], [], async ({ user, params }) => [200, { request: await s.workflow.cancelRequest(user.id, params.id) }]],

    ['GET', '/api/inspections', ['inspector', 'admin'], [], async ({ user, query }) => [200, await s.workflow.listInspections(user, query)]],
    ['GET', '/api/inspections/queue', ['inspector'], [], async ({ user, query }) => [200, await s.workflow.listInspectionQueue(user, query)]],
    ['POST', '/api/inspections', ['inspector'], [body('propertyId').isString().notEmpty().withMessage('propertyId is required.')], async ({ user, body: input }) => [201, { inspection: await s.workflow.claimInspection(user.id, input.propertyId) }]],
    ['GET', '/api/inspections/:id', ['inspector', 'admin'], [], async ({ user, params }) => [200, { inspection: await s.workflow.getInspection(user, params.id) }]],
    ['POST', '/api/inspections/:id/complete', ['inspector'], [
      body('items').isObject().withMessage('items must contain the five inspection checks.'),
      body('notes').isString().withMessage('notes is required.'),
    ], async ({ user, params, body: input }) => [200, { inspection: await s.workflow.completeInspection(user.id, params.id, input) }]],
    ['POST', '/api/inspections/:id/request-changes', ['inspector'], [reasonRule], async ({ user, params, body: input }) => [200, { inspection: await s.workflow.requestInspectionChanges(user.id, params.id, input) }]],

    ['GET', '/api/admin/overview', ['admin'], [], async ({ user }) => [200, await s.workflow.getOverview(user)]],
    ['GET', '/api/admin/duplicates', ['admin'], [], async ({ query }) => [200, await s.workflow.listDuplicates(query)]],
    ['POST', '/api/admin/duplicates/:id/resolve', ['admin'], [
      body('decision').isIn(['KEEP_BOTH', 'REMOVE_ONE']).withMessage('decision must be KEEP_BOTH or REMOVE_ONE.'),
      reasonRule,
    ], async ({ user, params, body: input }) => [200, { duplicate: await s.workflow.resolveDuplicate(user.id, params.id, input.decision, input.reason) }]],
    ['GET', '/api/admin/high-risk', ['admin'], [], async ({ query }) => [200, await s.workflow.listHighRisk(query)]],
    ['POST', '/api/admin/high-risk/:id/resolve', ['admin'], [reasonRule], async ({ user, params, body: input }) => [200, { property: await s.workflow.resolveHighRisk(user.id, params.id, input.reason) }]],
    ['POST', '/api/admin/properties/:id/verify', ['admin'], [
      body('reason').optional({ nullable: true }).isString().withMessage('reason must be a string.'),
    ], async ({ user, params, body: input }) => [200, { property: await s.workflow.verifyProperty(user.id, params.id, input.reason) }]],
    ['POST', '/api/admin/properties/:id/reject', ['admin'], [reasonRule], async ({ user, params, body: input }) => [200, { property: await s.workflow.rejectProperty(user.id, params.id, input.reason) }]],

    ['POST', '/api/reports', any, [
      body('issueType').isString().trim().notEmpty().withMessage('issueType is required.'),
      body('description').isString().trim().notEmpty().withMessage('description is required.'),
      body('propertyId').optional({ nullable: true }).isString().notEmpty().withMessage('propertyId must be a non-empty string.'),
      body('contactEmail').optional({ nullable: true }).isEmail().withMessage('contactEmail must be a valid address.'),
      body('evidence').optional({ nullable: true }).isArray().withMessage('evidence must be an array.'),
    ], async ({ user, body: input }) => [201, { report: await s.workflow.submitReport(user.id, input) }]],
    ['GET', '/api/reports', any, [], async ({ user, query }) => [200, await s.workflow.listReports(user, query)]],
    ['GET', '/api/reports/:id', any, [], async ({ user, params }) => [200, { report: await s.workflow.getReport(user, params.id) }]],
    ['PATCH', '/api/reports/:id/status', ['admin'], [
      body('status').isIn(['awaiting_review', 'in_review', 'resolved', 'dismissed']).withMessage('status is not a supported report status.'),
      body('note').optional({ nullable: true }).isString().withMessage('note must be a string.'),
    ], async ({ user, params, body: input }) => [200, { report: await s.workflow.updateReportStatus(user.id, params.id, input.status, input.note) }]],

    ['POST', '/api/uploads', any, [], async ({ user, body: form }) => {
      const field = (name) => (typeof form?.get === 'function' ? form.get(name) : form?.[name]);
      const media = await s.media.storeUpload(field('file'), field('kind'), user.id, field('propertyId') || null);
      return [201, { media }];
    }],

    ['GET', '/api/notifications', any, [], async ({ user }) => [200, await s.notifications.listNotifications(user.id)]],
    ['PATCH', '/api/notifications/:id/read', any, [], async ({ user, params }) => [200, { notification: await s.notifications.markNotificationRead(user.id, params.id) }]],

    ['GET', '/api/renter/saved', ['renter'], [], async ({ user }) => [200, await s.saved.listSavedProperties(user.id)]],
    ['POST', '/api/renter/saved/:propertyId', ['renter'], [], async ({ user, params }) => [201, { saved: await s.saved.saveProperty(user.id, params.propertyId) }]],
    ['DELETE', '/api/renter/saved/:propertyId', ['renter'], [], async ({ user, params }) => {
      await s.saved.unsaveProperty(user.id, params.propertyId);
      return [204, null];
    }],

    ['POST', '/api/escrow-simulations', ['renter'], [
      header('Idempotency-Key').isString().trim().notEmpty().isLength({ max: 200 })
        .withMessage('A non-empty Idempotency-Key header of at most 200 characters is required.'),
      body('propertyId').isString().notEmpty().withMessage('propertyId is required.'),
    ], async ({ user, body: input, headers }) => [201, { simulation: await s.escrow.createEscrowSimulation(user.id, input.propertyId, headers['idempotency-key']) }]],
    ['GET', '/api/escrow-simulations', ['renter'], [], async ({ user }) => [200, await s.escrow.listSimulations(user.id)]],
    ['GET', '/api/escrow-simulations/:id', ['renter', 'admin'], [], async ({ user, params }) => [200, { simulation: await s.escrow.getSimulation(user, params.id) }]],
    ['PATCH', '/api/escrow-simulations/:id/walkthrough', ['renter'], [
      body('checks').optional({ nullable: true }).isObject().withMessage('checks must be an object.'),
    ], async ({ user, params, body: input }) => [200, { simulation: await s.escrow.updateWalkthrough(user.id, params.id, input) }]],
    ['PATCH', '/api/escrow-simulations/:id/handover', ['renter'], [], async ({ user, params }) => [200, { simulation: await s.escrow.confirmHandover(user.id, params.id) }]],
  ].map(([method, path, access, rules, handler]) => ({
    method,
    pattern: new RegExp(`^${path.replace(/:[a-zA-Z]+/g, '([^/]+)')}$`),
    names: [...path.matchAll(/:([a-zA-Z]+)/g)].map((match) => match[1]),
    access,
    rules,
    handler,
  }));
}

function normaliseHeaders(headers) {
  if (!headers) return {};
  const entries = typeof headers.entries === 'function' ? [...headers.entries()] : Object.entries(headers);
  return Object.fromEntries(entries.map(([name, value]) => [name.toLowerCase(), value]));
}

function errorBody(error) {
  const exposed = error instanceof ApiError || error?.expose;
  if (!exposed) console.error('[browser storage]', error);
  const status = exposed && Number.isInteger(error.status) ? error.status : 500;
  return [
    status,
    {
      error: {
        code: exposed ? error.code : 'INTERNAL_ERROR',
        message: exposed ? error.message : 'Unexpected server error',
        details: exposed ? error.details ?? null : null,
      },
    },
  ];
}

export function createBrowserBackend({ storage = globalThis.localStorage, files = createFileStore(), now = () => new Date() } = {}) {
  const db = createLocalDb({ storage, now });
  if (!db.hadData) db.seed(buildDemoRows(), INSERT_ORDER);
  const { models, sequelize } = db;

  let lastResetToken = null;
  const auth = createAuthServiceFromModels(models, {
    now,
    // Keeps the token it makes, so the page can show the link (no email here).
    generateResetToken() {
      lastResetToken = randomBytes(32).toString('base64url');
      return lastResetToken;
    },
  });

  function session() {
    try {
      const saved = JSON.parse(storage?.getItem(SESSION_KEY) ?? 'null');
      if (!saved?.userId || Date.parse(saved.expiresAt) <= now().getTime()) return null;
      return saved;
    } catch {
      return null;
    }
  }

  const services = {
    auth,
    property: createPropertyServiceFromModels(models),
    reviews: createReviewServiceFromModels(models),
    workflow: createWorkflowServiceFromModels(models, { sequelize }),
    notifications: createNotificationServiceFromModels(models),
    saved: createSavedPropertyServiceFromModels(models),
    escrow: createEscrowServiceFromModels(models, { sequelize }),
    media: createBrowserMediaService({ models, files, now }),
    session,
    signIn(user) {
      const expiresAt = new Date(now().getTime() + SESSION_LIFETIME_MS).toISOString();
      storage?.setItem(SESSION_KEY, JSON.stringify({ userId: String(user.id), role: String(user.role).toLowerCase(), expiresAt }));
    },
    signOut() {
      storage?.removeItem(SESSION_KEY);
    },
    async requestReset(email) {
      lastResetToken = null;
      await auth.requestPasswordReset(email);
      return lastResetToken;
    },
  };

  const routes = buildRoutes(services);
  // One request at a time, so a failed transaction can roll back safely.
  let queue = Promise.resolve();

  async function handle(method, url, { body: requestBody, headers } = {}) {
    const { pathname, searchParams } = new URL(url, 'http://browser.local');
    const route = routes.find((candidate) => candidate.method === method && candidate.pattern.test(pathname));
    if (!route) return [404, { error: { code: 'NOT_FOUND', message: 'Route not found.', details: null } }];

    const values = pathname.match(route.pattern).slice(1).map(decodeURIComponent);
    const params = Object.fromEntries(route.names.map((name, i) => [name, values[i]]));
    const query = Object.fromEntries(searchParams.entries());
    const sessionUser = session();
    const user = sessionUser ? { id: sessionUser.userId, role: sessionUser.role.toUpperCase() } : null;

    if (route.access && !user) throw new ApiError(401, 'UNAUTHENTICATED', 'Authentication required.');
    if (Array.isArray(route.access) && !route.access.includes(sessionUser.role)) {
      throw new ApiError(403, 'FORBIDDEN', 'You do not have permission to perform this action.');
    }

    const isForm = typeof FormData !== 'undefined' && requestBody instanceof FormData;
    const req = {
      params,
      query,
      headers: normaliseHeaders(headers),
      body: isForm ? requestBody : JSON.parse(JSON.stringify(requestBody ?? {})),
    };
    for (const rule of route.rules) await rule.run(req);
    const problems = validationResult(req);
    if (!problems.isEmpty()) {
      throw new ApiError(422, 'VALIDATION_FAILED', 'Request validation failed.', problems.array().map((problem) => ({
        field: problem.path ?? problem.param,
        message: problem.msg,
      })));
    }

    const [status, payload] = await route.handler({ ...req, user });
    // Like a real response: dates become strings and nothing is shared by reference.
    const json = payload === null || payload === undefined ? null : JSON.parse(JSON.stringify(payload));
    return [status, await withFileUrls(json, user)];
  }

  // Uploaded files live in IndexedDB, so their /api/uploads/:id links become object URLs.
  async function withFileUrls(value, user) {
    if (typeof value === 'string') {
      const match = /^\/api\/uploads\/([^/?#]+)$/.exec(value);
      return match ? (await services.media.urlFor(user, decodeURIComponent(match[1]))) ?? value : value;
    }
    if (Array.isArray(value)) return Promise.all(value.map((item) => withFileUrls(item, user)));
    if (value && typeof value === 'object') {
      const entries = await Promise.all(Object.entries(value).map(async ([k, v]) => [k, await withFileUrls(v, user)]));
      return Object.fromEntries(entries);
    }
    return value;
  }

  return {
    db,
    /** Answers one request like the server would: [status, JSON body or null]. */
    request(method, url, options) {
      const run = queue.then(() => handle(String(method ?? 'GET').toUpperCase(), url, options).catch(errorBody));
      queue = run.catch(() => {});
      return run;
    },
  };
}
