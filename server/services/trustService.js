import { calculateTrust } from '../../shared/trust.js';
import { ApiError } from '../middleware/errors.js';

function plain(value) {
  if (!value) return null;
  return typeof value.get === 'function' ? value.get({ plain: true }) : { ...value };
}

function createModelTrustRepository(TrustAssessment) {
  return {
    async latest(propertyId) {
      return TrustAssessment.findOne({
        where: { propertyId },
        order: [['assessedAt', 'DESC']],
      });
    },
    async record(values) {
      return TrustAssessment.create(values);
    },
  };
}

/**
 * Explainable trust estimates. calculateTrust from shared/ is the single
 * source of truth for deductions; this service only records and projects it.
 */
export function createTrustService({ trustRepository, TrustAssessment, now = () => new Date() } = {}) {
  const repository = trustRepository ?? (TrustAssessment ? createModelTrustRepository(TrustAssessment) : null);

  function assess(property, inspection) {
    const record = plain(property);
    if (!record) {
      throw new ApiError(404, 'NOT_FOUND', 'Property not found.');
    }
    const inspectionRecord = plain(inspection) ?? plain(record.inspection);
    return calculateTrust({
      ...record,
      landlord: { idChecked: record.landlordIdChecked === true },
      inspection: {
        items: inspectionRecord?.items ?? record.inspection?.items,
      },
    });
  }

  function toPublicReport(assessment) {
    const record = plain(assessment);
    if (!record) return null;
    const factors = Array.isArray(record.factors)
      ? record.factors.map((factor) => ({
          label: String(factor?.label ?? 'Audit factor'),
          deduction: Number.isFinite(Number(factor?.deduction)) ? Number(factor.deduction) : 0,
          detail:
            String(factor?.detail ?? '').trim() ||
            'Review the inspection record for this factor.',
        }))
      : [];
    const score = Math.max(0, Math.min(100, Number(record.score) || 0));
    const band = ['Low', 'Medium', 'High'].includes(record.band) ? record.band : 'High';
    return { score, band, factors };
  }

  async function latest(propertyId) {
    if (!repository) return null;
    return repository.latest(propertyId);
  }

  async function report(property, inspection) {
    const record = plain(property);
    if (!record) {
      throw new ApiError(404, 'NOT_FOUND', 'Property not found.');
    }
    const assessment = await latest(record.id);
    return toPublicReport(assessment) ?? assess(record, inspection);
  }

  async function record(property, actorId, inspection) {
    const result = assess(property, inspection);
    if (repository) {
      await repository.record({
        propertyId: plain(property).id,
        actorId: actorId ?? null,
        score: result.score,
        band: result.band,
        factors: result.factors,
        assessedAt: now(),
      });
    }
    return result;
  }

  return { assess, report, record, latest, toPublicReport };
}

export function createDefaultTrustService() {
  let cached;

  async function resolve() {
    if (!cached) {
      const { default: models } = await import('../models/index.js');
      cached = createTrustService({ TrustAssessment: models?.TrustAssessment });
    }
    return cached;
  }

  return {
    assess: (...args) => resolve().then((service) => service.assess(...args)),
    report: (...args) => resolve().then((service) => service.report(...args)),
    record: (...args) => resolve().then((service) => service.record(...args)),
    latest: (...args) => resolve().then((service) => service.latest(...args)),
  };
}
