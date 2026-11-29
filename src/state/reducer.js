import { createInitialState } from '../data/seed.js';
import A from './actions.js';

export const initialAppState = createInitialState();

const today = () => new Date().toISOString().slice(0, 10);

function notify(state, message, tone = 'info') {
  const id = `n-${state.notifications.length + 1}-${Date.now()}`;
  return {
    ...state,
    notifications: [{ id, message, tone, read: false, createdAt: today() }, ...state.notifications],
  };
}

function updateProperty(state, id, updater) {
  return {
    ...state,
    properties: state.properties.map((property) => (property.id === id ? updater(property) : property)),
  };
}

function roleAllowed(action, expected) {
  return action.actorRole === expected;
}

function adminActionAllowed(action) {
  return roleAllowed(action, 'admin');
}

export function appReducer(state = initialAppState, action = {}) {
  switch (action.type) {
    case A['PROPERTY/SAVE']:
      if (state.savedPropertyIds.includes(action.id)) return state;
      return notify({ ...state, savedPropertyIds: [...state.savedPropertyIds, action.id] }, 'Saved to your verified homes.');

    case A['PROPERTY/UNSAVE']:
      return {
        ...state,
        savedPropertyIds: state.savedPropertyIds.filter((id) => id !== action.id),
      };

    case A['REQUEST/CREATE']: {
      if (!roleAllowed(action, 'renter')) return state;
      const request = {
        id: `VR-${state.viewingRequests.length + 2894}`,
        propertyId: action.propertyId,
        date: action.date,
        time: action.time,
        message: action.message,
        phone: action.phone,
        status: 'awaiting',
        createdAt: today(),
      };
      return notify({ ...state, viewingRequests: [request, ...state.viewingRequests] }, 'Viewing request sent');
    }

    case A['REQUEST/RESPOND']: {
      if (!['renter', 'landlord'].includes(action.actorRole)) return state;
      return notify(
        {
          ...state,
          viewingRequests: state.viewingRequests.map((request) =>
            request.id === action.id
              ? { ...request, status: action.decision, confirmedAt: action.decision === 'accepted' ? today() : null }
              : request,
          ),
        },
        action.decision === 'accepted' ? 'Viewing confirmed' : 'Viewing request updated',
      );
    }

    case A['REQUEST/RESCHEDULE']: {
      if (!roleAllowed(action, 'renter')) return state;
      return notify(
        {
          ...state,
          viewingRequests: state.viewingRequests.map((request) =>
            request.id === action.id ? { ...request, date: action.date, time: action.time, status: 'awaiting' } : request,
          ),
        },
        'Viewing request updated',
      );
    }

    case A['LISTING/SUBMIT']: {
      if (!roleAllowed(action, 'landlord')) return state;
      const draft = action.draft || {};
      const listing = {
        ...createInitialState().properties[0],
        id: `RS-${state.properties.length + 1011}`,
        title: draft.title,
        type: draft.type,
        bedrooms: Number(draft.bedrooms),
        bathrooms: Number(draft.bathrooms),
        area: draft.area,
        addressLabel: draft.address || draft.area,
        monthlyRent: Number(draft.monthlyRent),
        advanceMonths: Number(draft.advanceMonths),
        description: draft.description || 'Sample listing submitted for inspection.',
        images: draft.photos || [],
        videoTour: draft.videoTour || { src: null, label: 'Demonstration footage placeholder', isDemo: true },
        landlord: { name: action.name || 'Sample Landlord', idChecked: false, rating: 0, reviews: 0, memberSince: 2026 },
        status: 'submitted',
        submittedAt: today(),
        inspectedAt: null,
        verifiedAt: null,
        inspection: null,
        duplicateFlag: false,
        reportCount: 0,
        review: null,
      };
      return notify({ ...state, properties: [...state.properties, listing] }, 'Submission received');
    }

    case A['LISTING/UPDATE']: {
      if (!roleAllowed(action, 'landlord')) return state;
      const property = state.properties.find((item) => item.id === action.id);
      if (!property || !['changes_requested', 'draft', 'submitted', 'resubmitted'].includes(property.status)) return state;
      const patch = action.patch || {};
      const safePatch = {
        title: patch.title ?? property.title,
        type: patch.type ?? property.type,
        bedrooms: patch.bedrooms ?? property.bedrooms,
        bathrooms: patch.bathrooms ?? property.bathrooms,
        area: patch.area ?? property.area,
        addressLabel: patch.addressLabel ?? property.addressLabel,
        monthlyRent: patch.monthlyRent ?? property.monthlyRent,
        advanceMonths: patch.advanceMonths ?? property.advanceMonths,
        description: patch.description ?? property.description,
        images: patch.images ?? property.images,
      };
      return notify(
        updateProperty(state, action.id, (item) => ({
          ...item,
          ...safePatch,
          status: item.status === 'changes_requested' ? 'resubmitted' : item.status,
          review: item.status === 'changes_requested' ? null : item.review,
        })),
        'Changes saved and sent for a fresh review',
      );
    }

    case A['INSPECTION/COMPLETE']: {
      if (!roleAllowed(action, 'inspector')) return state;
      const property = state.properties.find((item) => item.id === action.id);
      if (!property || !['submitted', 'resubmitted', 'inspection_scheduled'].includes(property.status)) return state;
      const items = { ...(action.items || {}), advanceWithinPolicy: property.advanceMonths <= 6, noDuplicateListing: !property.duplicateFlag };
      const required = ['premisesMatchPhotos', 'utilitiesConfirmed', 'landlordIdChecked', 'advanceWithinPolicy', 'noDuplicateListing'];
      if (!required.every((key) => items[key] === true)) return state;
      if (!action.notes || String(action.notes).trim().length < 10) return state;
      return notify(
        updateProperty(state, action.id, (item) => ({
          ...item,
          status: 'inspection_complete',
          inspectedAt: action.date || today(),
          inspection: { items, notes: action.notes, inspectorName: action.inspectorName || 'RentSafe Inspector' },
        })),
        'Inspection approved — sent to administrator for final verification',
      );
    }

    case A['INSPECTION/REQUEST_CHANGES']: {
      if (!roleAllowed(action, 'inspector')) return state;
      const property = state.properties.find((item) => item.id === action.id);
      if (!property || !['submitted', 'resubmitted', 'inspection_scheduled', 'inspection_complete'].includes(property.status)) return state;
      return notify(
        updateProperty(state, action.id, (item) => ({
          ...item,
          status: 'changes_requested',
          review: {
            decision: 'changes_requested',
            reviewer: action.reviewer || 'RentSafe Inspector',
            note: action.reason || '',
          },
        })),
        'Changes requested from landlord',
        'warning',
      );
    }

    case A['ADMIN/VERIFY']: {
      if (!adminActionAllowed(action)) return state;
      const property = state.properties.find((item) => item.id === action.id);
      if (!property || property.status !== 'inspection_complete') return state;
      if (property.advanceMonths > 6 || property.duplicateFlag) return state;
      return notify(
        updateProperty(state, action.id, (item) => ({
          ...item,
          status: 'verified',
          verifiedAt: action.date || today(),
          review: { decision: 'verified', reviewer: action.reviewer || 'RentSafe Administrator', note: 'Compliance checked' },
        })),
        'Listing verified',
      );
    }

    case A['ADMIN/REQUEST_CHANGES']: {
      if (!adminActionAllowed(action)) return state;
      const property = state.properties.find((item) => item.id === action.id);
      if (!property || !['inspection_complete', 'verified', 'submitted', 'resubmitted', 'inspection_scheduled'].includes(property.status)) return state;
      return notify(
        updateProperty(state, action.id, (item) => ({
          ...item,
          status: 'changes_requested',
          review: {
            decision: 'changes_requested',
            reviewer: action.reviewer || 'RentSafe Administrator',
            note: action.reason || '',
          },
        })),
        'Changes requested from landlord',
        'warning',
      );
    }

    case A['ADMIN/KEEP_BOTH']: {
      if (!adminActionAllowed(action)) return state;
      const ids = action.ids || [];
      return notify(
        { ...state, properties: state.properties.map((p) => (ids.includes(p.id) ? { ...p, duplicateFlag: false } : p)) },
        'Duplicate review closed — both listings retained',
      );
    }

    case A['ADMIN/REMOVE_ONE']: {
      if (!adminActionAllowed(action)) return state;
      return notify(
        updateProperty(state, action.id, (p) => ({ ...p, status: 'rejected', review: { decision: 'removed', reviewer: 'RentSafe Administrator', note: action.reason || '' } })),
        'Duplicate listing removed from the public queue',
        'warning',
      );
    }

    case A['ADMIN/RESOLVE_HIGH_RISK']: {
      if (!adminActionAllowed(action)) return state;
      return notify(
        updateProperty(state, action.id, (p) => ({ ...p, review: { decision: action.decision, reviewer: 'RentSafe Administrator', note: action.reason || '' } })),
        'High-risk review updated',
      );
    }

    case A['REPORT/SUBMIT']: {
      const propertyId = String(action.propertyId || '').replace(/^#/, '').trim();
      const report = {
        id: `DP-${state.reports.length + 1042}`,
        propertyId,
        issueType: action.issueType,
        detail: action.detail,
        evidenceName: action.evidenceName || null,
        contactEmail: action.contactEmail,
        status: 'awaiting review',
        createdAt: today(),
      };
      const next = {
        ...state,
        reports: [report, ...state.reports],
        properties: state.properties.map((property) =>
          property.id === propertyId ? { ...property, reportCount: (property.reportCount || 0) + 1 } : property,
        ),
      };
      return notify(next, 'Your report has been saved for review.');
    }

    case A['ESCROW/START']: {
      if (!roleAllowed(action, 'renter')) return state;
      if (state.escrow.status !== 'not_started') return state;
      return notify(
        { ...state, escrow: { ...state.escrow, status: 'held', attempts: 1, amount: action.amount || state.escrow.amount, error: null } },
        'Deposit held',
      );
    }

    case A['ESCROW/FAIL']: {
      if (!roleAllowed(action, 'renter')) return state;
      if (state.escrow.status !== 'held') return state;
      return notify(
        { ...state, escrow: { ...state.escrow, status: 'failed', error: action.error || 'connection interrupted' } },
        'Deposit simulation failed',
        'error',
      );
    }

    case A['ESCROW/CHECKS']:
      if (!roleAllowed(action, 'renter')) return state;
      return { ...state, escrow: { ...state.escrow, walkthroughChecks: { ...state.escrow.walkthroughChecks, ...action.checks } } };

    case A['ESCROW/HANDOVER']: {
      if (!roleAllowed(action, 'renter')) return state;
      if (state.escrow.status !== 'held') return state;
      return notify({ ...state, escrow: { ...state.escrow, status: 'released' } }, 'The demo handover is complete.');
    }

    case A['ESCROW/RETRY']: {
      if (!roleAllowed(action, 'renter')) return state;
      if (state.escrow.status !== 'failed') return state;
      return { ...state, escrow: { ...state.escrow, status: 'held', error: null } };
    }

    case A['NOTIFICATION/READ']:
      return {
        ...state,
        notifications: state.notifications.map((n) => (n.id === action.id ? { ...n, read: true } : n)),
      };

    default:
      return state;
  }
}
