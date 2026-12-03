// The on-site inspection checklist, used by the server, the browser backend and
// the inspector's page. These five checks are what the inspector sees in person.
// Policy rules (advance limit, duplicate listings) are enforced separately and
// cannot be ticked past.
export const INSPECTION_CHECKS = Object.freeze([
  {
    key: 'premisesMatchPhotos',
    label: 'Premises match the submitted photos',
    hint: 'Rooms, exterior and fixtures look like the photos the landlord uploaded.',
  },
  {
    key: 'waterSupply',
    label: 'Water supply is available',
    hint: 'Water runs from the taps or a working storage tank on the day of the visit.',
  },
  {
    key: 'prepaidMeter',
    label: 'Prepaid electricity meter is present, where applicable',
    hint: 'A working prepaid meter serves the unit. Tick and say so in the notes if the unit has no meter of its own.',
  },
  {
    key: 'doorsWindows',
    label: 'Doors and windows are checked',
    hint: 'They open, close and lock as they should.',
  },
  {
    key: 'wallsFixturesKeysAccess',
    label: 'Walls, fixtures, keys and access are checked',
    hint: 'No serious cracks or damp, fixtures work, and the keys given open the unit.',
  },
]);

// Records written before this checklist used other keys and labels.
const LEGACY = {
  premisesMatchPhotos: ['Premises match the photos'],
  waterSupply: ['utilitiesConfirmed', 'Utilities confirmed'],
  prepaidMeter: ['utilitiesConfirmed', 'Utilities confirmed'],
};

/** { key: true/false } for each check, from items keyed by key or label. */
export function checklistState(items) {
  const source = items && typeof items === 'object' && !Array.isArray(items) ? items : {};
  return Object.fromEntries(
    INSPECTION_CHECKS.map(({ key, label }) => [
      key,
      source[key] === true || source[label] === true || (LEGACY[key] ?? []).some((old) => source[old] === true),
    ]),
  );
}

export function allChecksPassed(items) {
  return Object.values(checklistState(items)).every(Boolean);
}

/** Water and the electricity meter were both confirmed on site. */
export function utilitiesConfirmed(items) {
  const state = checklistState(items);
  return state.waterSupply && state.prepaidMeter;
}
