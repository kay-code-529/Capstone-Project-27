import { createHash, randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { ApiError } from '../middleware/errors.js';

const BCRYPT_ROUNDS = 10;
const RESET_TOKEN_TTL_MS = 60 * 60 * 1000;
const PUBLIC_USER_FIELDS = [
  'id',
  'email',
  'fullName',
  'phone',
  'role',
  'status',
  'createdAt',
  'updatedAt',
];

export function toPublicUser(user) {
  if (!user) return null;
  const plain = typeof user.get === 'function' ? user.get({ plain: true }) : user;
  const projected = {};
  for (const field of PUBLIC_USER_FIELDS) {
    if (plain[field] !== undefined) projected[field] = plain[field];
  }
  if (typeof projected.role === 'string') projected.role = projected.role.toUpperCase();
  if (typeof projected.status === 'string') projected.status = projected.status.toUpperCase();
  return projected;
}

function defaultGenerateResetToken() {
  return randomBytes(32).toString('base64url');
}

function hashToken(token) {
  return createHash('sha256').update(String(token)).digest('hex');
}

function resetExpired() {
  return new ApiError(410, 'RESET_EXPIRED', 'This reset link is invalid or has expired.');
}

function invalidCredentials() {
  return new ApiError(401, 'INVALID_CREDENTIALS', 'Invalid email or password.');
}

export function createAuthService({
  User,
  PasswordResetToken,
  now = () => new Date(),
  generateResetToken = defaultGenerateResetToken,
} = {}) {
  function models() {
    if (!User || !PasswordResetToken) {
      throw new ApiError(503, 'AUTH_UNAVAILABLE', 'Authentication storage is not configured.');
    }
    return { User, PasswordResetToken };
  }

  return {
    async register(input) {
      const { User: userModel } = models();
      const email = String(input?.email ?? '').trim().toLowerCase();
      const existing = await userModel.findOne({ where: { email } });
      if (existing) {
        throw new ApiError(409, 'EMAIL_IN_USE', 'An account with this email already exists.');
      }

      const passwordHash = await bcrypt.hash(String(input.password), BCRYPT_ROUNDS);
      const created = await userModel.create({
        email,
        passwordHash,
        fullName: String(input.fullName).trim(),
        phone: input.phone ? String(input.phone).trim() : null,
        role: String(input.role).trim().toLowerCase(),
        status: 'active',
      });
      return toPublicUser(created);
    },

    async login(emailInput, password) {
      const { User: userModel } = models();
      const email = String(emailInput ?? '').trim().toLowerCase();
      const candidate = await userModel.scope('withSecrets').findOne({ where: { email } });
      if (!candidate || candidate.status !== 'active') {
        throw invalidCredentials();
      }
      const passwordHash =
        typeof candidate.get === 'function'
          ? candidate.get('passwordHash')
          : candidate.passwordHash;
      if (!passwordHash || typeof password !== 'string' || !(await bcrypt.compare(password, passwordHash))) {
        throw invalidCredentials();
      }
      return toPublicUser(candidate);
    },

    async findById(id) {
      const { User: userModel } = models();
      return toPublicUser(await userModel.findByPk(id));
    },

    async requestPasswordReset(emailInput) {
      const { User: userModel, PasswordResetToken: tokenModel } = models();
      const email = String(emailInput ?? '').trim().toLowerCase();
      const user = await userModel.findOne({ where: { email } });
      if (!user) {
        return { accepted: true };
      }

      const token = generateResetToken();
      await tokenModel.scope('withSecrets').create({
        userId: user.id,
        tokenHash: hashToken(token),
        expiresAt: new Date(now().getTime() + RESET_TOKEN_TTL_MS),
      });
      return { accepted: true };
    },

    async resetPassword(token, password) {
      const { User: userModel, PasswordResetToken: tokenModel } = models();
      if (typeof token !== 'string' || !token) {
        throw resetExpired();
      }

      const record = await tokenModel
        .scope('withSecrets')
        .findOne({ where: { tokenHash: hashToken(token) } });
      const timestamp = now();
      if (
        !record ||
        record.usedAt ||
        new Date(record.expiresAt).getTime() <= timestamp.getTime()
      ) {
        throw resetExpired();
      }

      const claimed = await tokenModel
        .scope('withSecrets')
        .update({ usedAt: timestamp }, { where: { id: record.id, usedAt: null } });
      const claimedCount = Array.isArray(claimed) ? claimed[0] : claimed;
      if (!claimedCount) {
        throw resetExpired();
      }

      const userId =
        typeof record.get === 'function' ? record.get('userId') : record.userId;
      const passwordHash = await bcrypt.hash(String(password), BCRYPT_ROUNDS);
      const updated = await userModel
        .scope('withSecrets')
        .update({ passwordHash }, { where: { id: userId } });
      const updatedCount = Array.isArray(updated) ? updated[0] : updated;
      if (!updatedCount) {
        throw resetExpired();
      }
      return { updated: true, userId };
    },
  };
}

/** Builds the service from a set of models (Sequelize, or the browser store). */
export function createAuthServiceFromModels(models, options = {}) {
  return createAuthService({
    ...options,
    User: models?.User,
    PasswordResetToken: models?.PasswordResetToken,
  });
}

export function createDefaultAuthService() {
  let cached;

  async function resolve() {
    if (!cached) {
      const { default: models } = await import('../models/index.js');
      cached = createAuthServiceFromModels(models);
    }
    return cached;
  }

  return {
    register: (...args) => resolve().then((service) => service.register(...args)),
    login: (...args) => resolve().then((service) => service.login(...args)),
    findById: (...args) => resolve().then((service) => service.findById(...args)),
    requestPasswordReset: (...args) =>
      resolve().then((service) => service.requestPasswordReset(...args)),
    resetPassword: (...args) => resolve().then((service) => service.resetPassword(...args)),
  };
}
