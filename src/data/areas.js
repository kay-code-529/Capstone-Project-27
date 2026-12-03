// Approximate centres of neighbourhoods RentSafe lists in, for the area map.
// These mark a neighbourhood, never a property: a listing's exact location is
// only shared when a viewing is confirmed.
export const AREA_CENTRES = {
  'east legon': [5.635, -0.161],
  'madina': [5.676, -0.166],
  'zongo junction': [5.676, -0.166],
  'airport residential': [5.604, -0.178],
  'spintex': [5.633, -0.104],
  'dansoman': [5.548, -0.265],
  'cantonments': [5.578, -0.17],
  'dzorwulu': [5.611, -0.2],
  'north legon': [5.69, -0.181],
  'agbogba': [5.693, -0.171],
  'ayeduase': [6.673, -1.559],
  'kumasi': [6.688, -1.624],
  'accra': [5.603, -0.187],
};

/** [lat, lng] for the first known neighbourhood in the text, or null. */
export function areaCentre(...names) {
  const text = names.filter(Boolean).join(' ').toLowerCase();
  const match = Object.keys(AREA_CENTRES)
    .filter((name) => name !== 'accra' && name !== 'kumasi')
    .find((name) => text.includes(name));
  return match ? AREA_CENTRES[match] : null;
}
