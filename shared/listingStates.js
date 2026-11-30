// Allowed transitions are keyed by the requested destination state so that a
// role can never set a state that is not explicitly granted to it.
const TRANSITIONS = {
  submitted: {
    from: ['draft'],
    roles: ['landlord'],
  },
  inspection_scheduled: {
    from: ['submitted', 'resubmitted'],
    roles: ['admin', 'inspector'],
  },
  inspection_complete: {
    from: ['inspection_scheduled'],
    roles: ['inspector'],
  },
  changes_requested: {
    from: ['inspection_scheduled'],
    roles: ['inspector'],
  },
  resubmitted: {
    from: ['changes_requested'],
    roles: ['landlord'],
  },
  verified: {
    from: ['inspection_complete'],
    roles: ['admin'],
  },
  rejected: {
    from: ['inspection_complete'],
    roles: ['admin'],
  },
};

export function transitionListing(currentState, nextState, actorRole) {
  const rule = TRANSITIONS[nextState];
  if (!rule) return false;
  return rule.from.includes(currentState) && rule.roles.includes(actorRole);
}
